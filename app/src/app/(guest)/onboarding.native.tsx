import { Image as ExpoImage } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { Button, Icon, Text } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SafeView } from "@/components/ui/SafeView";
import { ICON_SIZES } from "@/constants/icons.constants";
import { CONTENT_MAX_WIDTH } from "@/constants/responsive.constants";
import { useSettingsStore, useTheme } from "@/store/settings.store";

const IMAGES = {
  appLogo: require("../../../assets/images/logo.png"),
  ispsc: require("../../../assets/images/ispsc.png"),
  ccs: require("../../../assets/images/ccs.png"),
  photoOne: require("../../../assets/images/photo1.jpeg"),
  photoTwo: require("../../../assets/images/photo2.jpeg"),
  photoThree: require("../../../assets/images/photo3.jpeg"),
};

const PHOTOS = [
  { source: IMAGES.photoOne, position: { top: "50%", left: "75%" } },
  { source: IMAGES.photoTwo, position: { top: "50%", left: "50%" } },
] as const;

const LAST_PHOTO_POSITION = { top: "50%", left: "50%" } as const;

const SLIDES = ["welcome", "features", "start"] as const;

const FEATURES = [
  {
    icon: "calendar-check-outline",
    title: "Attendance Tracking",
    text: "Record and monitor your OJT attendance with ease.",
    detail: "Scan a QR code to time in and out. Every scan is saved with the exact time.",
  },
  {
    icon: "chart-line",
    title: "OJT Progress Monitoring",
    text: "Track your progress and stay on schedule.",
    detail: "See your rendered hours and how far you are from completing your OJT.",
  },
  {
    icon: "file-document-outline",
    title: "Reports & Evaluations",
    text: "Submit, review, and manage your reports.",
    detail:
      "Upload your reports and check evaluations from your supervisor in one place.",
  },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const AnimatedFlatList = Animated.createAnimatedComponent(
  FlatList,
) as unknown as typeof FlatList;

export default function Onboarding() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const { width, height } = useWindowDimensions();
  const setHasSeenOnboarding = useSettingsStore((state) => state.setHasSeenOnboarding);

  const listRef = useRef<FlatList<(typeof SLIDES)[number]>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [openFeatureIndex, setOpenFeatureIndex] = useState<number | null>(0);

  const isLastSlide = currentIndex === SLIDES.length - 1;
  const isWide = width / height > 1.15;

  const scaleFactor = clamp(
    Math.min(Math.min(width, CONTENT_MAX_WIDTH) / 390, height / 800),
    0.8,
    1.2,
  );
  const scale = (size: number) => Math.round(size * scaleFactor);

  const barWidth = Math.min(width, CONTENT_MAX_WIDTH) - 56;
  const photoHeight = isWide ? height : Math.min(width * 0.75, height * 0.62);

  const onPrimary = theme.colors.onPrimary;

  const withOpacity = (color: string, opacityValue: number) =>
    `${color}${Math.round(opacityValue * 255)
      .toString(16)
      .padStart(2, "0")}`;

  const onPrimaryWithOpacity = (opacityValue: number) =>
    withOpacity(onPrimary, opacityValue);

  const onPrimaryText = { color: onPrimary };
  const softOnPrimaryText = [styles.softText, onPrimaryText];

  const scaledStyles = useMemo(
    () =>
      StyleSheet.create({
        slide: {
          width,
        },
        slidePadding: {
          paddingTop: clamp(height * 0.13, 56, 120),
        },
        logoRow: {
          gap: scale(14),
        },
        logoIspsc: {
          width: scale(120),
          height: scale(120),
          marginRight: scale(-8),
        },
        logoApp: {
          width: scale(130),
          height: scale(130),
        },
        logoCcs: {
          width: scale(100),
          height: scale(100),
        },
        startOffset: {
          paddingBottom: clamp(height * 0.08, 24, 64),
        },
        logoStart: {
          width: scale(150),
          height: scale(150),
        },
        brandWelcome: {
          fontSize: scale(44),
          marginTop: scale(20),
        },
        brandStart: {
          fontSize: scale(46),
        },
        titleWelcome: {
          fontSize: scale(28),
          marginTop: scale(14),
        },
        titleFeatures: {
          fontSize: scale(30),
        },
        titleStart: {
          fontSize: scale(28),
          marginTop: scale(16),
        },
        subtitle: {
          fontSize: scale(16),
        },
        hintText: {
          fontSize: scale(14),
        },
        featureHint: {
          fontSize: scale(14),
        },
        featureIcon: {
          width: scale(52),
          height: scale(52),
          borderRadius: scale(26),
        },
        featureTitle: {
          fontSize: scale(16),
        },
        featureText: {
          fontSize: scale(13),
        },
        nextContent: {
          height: scale(54),
        },
        buttonLabel: {
          fontSize: scale(17),
        },
        progressTrack: {
          width: barWidth,
          left: (width - barWidth) / 2,
        },
        progressFill: {
          width: barWidth,
        },
        lastPhoto: {
          height: photoHeight,
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [width, height],
  );

  useEffect(() => {
    scrollX.setValue(currentIndex * width);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width]);

  const handleGetStarted = async () => {
    await setHasSeenOnboarding(true);
    router.replace("/login");
  };

  const goToSlide = (targetIndex: number) => {
    const nextIndex = clamp(targetIndex, 0, SLIDES.length - 1);
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    setCurrentIndex(nextIndex);
  };

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    setCurrentIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  };

  const slideInputRange = (slideIndex: number) => [
    (slideIndex - 1) * width,
    slideIndex * width,
    (slideIndex + 1) * width,
  ];

  const overlayOpacity = scrollX.interpolate({
    inputRange: [0, width, width * 2],
    outputRange: [0.72, 0.72, isWide ? 0.7 : 0.6],
    extrapolate: "clamp",
  });

  const progressTranslateX = scrollX.interpolate({
    inputRange: [0, width * (SLIDES.length - 1)],
    outputRange: [-barWidth * (1 - 1 / SLIDES.length), 0],
    extrapolate: "clamp",
  });

  const renderSlide = ({
    item,
    index: slideIndex,
  }: {
    item: (typeof SLIDES)[number];
    index: number;
  }) => {
    const slideOpacity = scrollX.interpolate({
      inputRange: slideInputRange(slideIndex),
      outputRange: [0, 1, 0],
      extrapolate: "clamp",
    });

    const slideTranslateX = scrollX.interpolate({
      inputRange: slideInputRange(slideIndex),
      outputRange: [width * 0.3, 0, -width * 0.3],
      extrapolate: "clamp",
    });

    return (
      <View style={[styles.slide, scaledStyles.slide]}>
        <Animated.View
          style={[
            styles.slideInner,
            scaledStyles.slidePadding,
            { opacity: slideOpacity, transform: [{ translateX: slideTranslateX }] },
          ]}
        >
          {item === "welcome" && (
            <View style={styles.center}>
              <View style={[styles.logoRow, scaledStyles.logoRow]}>
                <Image
                  source={IMAGES.ispsc}
                  style={scaledStyles.logoIspsc}
                  resizeMode="contain"
                />
                <Image
                  source={IMAGES.appLogo}
                  style={scaledStyles.logoApp}
                  resizeMode="contain"
                />
                <Image
                  source={IMAGES.ccs}
                  style={scaledStyles.logoCcs}
                  resizeMode="contain"
                />
              </View>

              <Text style={[styles.brand, scaledStyles.brandWelcome, onPrimaryText]}>
                OJTrack
              </Text>

              <Text style={[styles.title, scaledStyles.titleWelcome, onPrimaryText]}>
                Welcome to OJTrack
              </Text>

              <Text style={[styles.subtitle, scaledStyles.subtitle, softOnPrimaryText]}>
                Your OJT journey, organized and connected.
              </Text>

              <View style={styles.swipeHint}>
                <Text style={[styles.hintText, scaledStyles.hintText, onPrimaryText]}>
                  Swipe to explore
                </Text>

                <Icon
                  source="chevron-right"
                  size={scale(ICON_SIZES.md)}
                  color={onPrimary}
                />
              </View>
            </View>
          )}

          {item === "features" && (
            <View style={styles.center}>
              <Text style={[styles.title, scaledStyles.titleFeatures, onPrimaryText]}>
                Everything you need for OJT
              </Text>

              <Text
                style={[styles.featureHint, scaledStyles.featureHint, softOnPrimaryText]}
              >
                Tap a feature to learn more.
              </Text>

              <View style={styles.featureList}>
                {FEATURES.map((feature, featureIndex) => {
                  const isOpen = openFeatureIndex === featureIndex;

                  return (
                    <Pressable
                      key={feature.title}
                      onPress={() => setOpenFeatureIndex(isOpen ? null : featureIndex)}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: isOpen }}
                      style={[
                        styles.featureRow,
                        {
                          backgroundColor: withOpacity(
                            theme.colors.primary,
                            isOpen ? 0.9 : 0.7,
                          ),
                          borderColor: onPrimaryWithOpacity(isOpen ? 0.45 : 0.25),
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.featureIcon,
                          scaledStyles.featureIcon,
                          { backgroundColor: onPrimaryWithOpacity(0.18) },
                        ]}
                      >
                        <Icon
                          source={feature.icon}
                          size={scale(ICON_SIZES.lg)}
                          color={onPrimary}
                        />
                      </View>

                      <View style={styles.flex}>
                        <Text
                          style={[
                            styles.featureTitle,
                            scaledStyles.featureTitle,
                            onPrimaryText,
                          ]}
                        >
                          {feature.title}
                        </Text>

                        <Text
                          style={[
                            styles.featureText,
                            scaledStyles.featureText,
                            onPrimaryText,
                          ]}
                        >
                          {isOpen ? feature.detail : feature.text}
                        </Text>
                      </View>

                      <Icon
                        source={isOpen ? "chevron-up" : "chevron-down"}
                        size={scale(ICON_SIZES.md)}
                        color={onPrimary}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {item === "start" && (
            <View style={[styles.center, scaledStyles.startOffset]}>
              <Image
                source={IMAGES.appLogo}
                style={scaledStyles.logoStart}
                resizeMode="contain"
              />
              <Text style={[styles.brand, scaledStyles.brandStart, onPrimaryText]}>
                OJTrack
              </Text>

              <Text style={[styles.title, scaledStyles.titleStart, onPrimaryText]}>
                Ready to get started?
              </Text>

              <Text style={[styles.subtitle, scaledStyles.subtitle, softOnPrimaryText]}>
                Sign in to manage your OJT attendance and progress.
              </Text>
            </View>
          )}
        </Animated.View>
      </View>
    );
  };

  return (
    <SafeView style={[styles.root, { backgroundColor: theme.colors.primary }]}>
      <LinearGradient
        colors={[theme.colors.primary, theme.colors.secondary]}
        start={{ x: 0.1, y: 0 }}
        end={{ x: 0.9, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Photos cross-fade as you swipe */}
      {PHOTOS.map((photo, photoIndex) => (
        <Animated.View
          key={photoIndex}
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: scrollX.interpolate({
                inputRange: slideInputRange(photoIndex),
                outputRange: [0, 1, 0],
                extrapolate: "clamp",
              }),
            },
          ]}
        >
          <ExpoImage
            source={photo.source}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            contentPosition={photo.position}
          />
        </Animated.View>
      ))}

      {/* Last slide: group photo fading into the gradient */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.lastPhoto,
          scaledStyles.lastPhoto,
          {
            opacity: scrollX.interpolate({
              inputRange: slideInputRange(2),
              outputRange: [0, 1, 0],
              extrapolate: "clamp",
            }),
          },
        ]}
      >
        <ExpoImage
          source={IMAGES.photoThree}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          contentPosition={LAST_PHOTO_POSITION}
        />

        <LinearGradient
          colors={["transparent", theme.colors.primary]}
          locations={isWide ? [0.5, 1] : [0.2, 0.85]}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      {/* Theme wash so text stays readable over the photos */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: theme.colors.primary, opacity: overlayOpacity },
        ]}
      />
      <LinearGradient
        colors={["transparent", theme.colors.secondary]}
        locations={[0.45, 1]}
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.bottomWash]}
      />

      <AnimatedFlatList
        key={width}
        ref={listRef}
        data={SLIDES as unknown as (typeof SLIDES)[number][]}
        keyExtractor={(slide) => slide}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={currentIndex}
        getItemLayout={(_data, itemIndex) => ({
          length: width,
          offset: width * itemIndex,
          index: itemIndex,
        })}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], {
          useNativeDriver: true,
          // onMomentumScrollEnd is unreliable on web, so track the slide while scrolling.
          listener: (event: unknown) => {
            const offsetX = (event as NativeSyntheticEvent<NativeScrollEvent>).nativeEvent
              .contentOffset.x;
            const nextIndex = clamp(Math.round(offsetX / width), 0, SLIDES.length - 1);
            setCurrentIndex((previousIndex) =>
              previousIndex === nextIndex ? previousIndex : nextIndex,
            );
          },
        })}
        scrollEventThrottle={16}
        onMomentumScrollEnd={onScrollEnd}
        onScrollEndDrag={onScrollEnd}
      />

      {/* Progress bar */}
      <View
        style={[
          styles.progressTrack,
          scaledStyles.progressTrack,
          { top: insets.top + 10, backgroundColor: onPrimaryWithOpacity(0.25) },
        ]}
      >
        <Animated.View
          style={[
            styles.progressFill,
            scaledStyles.progressFill,
            {
              backgroundColor: onPrimary,
              transform: [{ translateX: progressTranslateX }],
            },
          ]}
        />
      </View>

      {!isLastSlide && (
        <Button
          mode="text"
          compact
          onPress={handleGetStarted}
          textColor={onPrimary}
          style={[styles.skip, { top: insets.top + 20 }]}
        >
          Skip
        </Button>
      )}

      <View style={styles.footer} pointerEvents="box-none">
        <View style={styles.footerButton}>
          <Button
            mode="contained"
            onPress={isLastSlide ? handleGetStarted : () => goToSlide(currentIndex + 1)}
            icon="arrow-right"
            contentStyle={[styles.buttonContent, scaledStyles.nextContent]}
            style={styles.nextButton}
            buttonColor={onPrimary}
            textColor={theme.colors.primary}
            labelStyle={[styles.buttonLabel, scaledStyles.buttonLabel]}
          >
            {isLastSlide ? "Get Started" : "Next"}
          </Button>
        </View>

        <View style={styles.dots}>
          {SLIDES.map((slide, slideIndex) => (
            <Pressable
              key={slide}
              onPress={() => goToSlide(slideIndex)}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel={`Go to slide ${slideIndex + 1}`}
            >
              <Animated.View
                style={[
                  styles.dot,
                  {
                    backgroundColor: onPrimary,
                    opacity: scrollX.interpolate({
                      inputRange: slideInputRange(slideIndex),
                      outputRange: [0.4, 1, 0.4],
                      extrapolate: "clamp",
                    }),
                    transform: [
                      {
                        scale: scrollX.interpolate({
                          inputRange: slideInputRange(slideIndex),
                          outputRange: [1, 1.7, 1],
                          extrapolate: "clamp",
                        }),
                      },
                    ],
                  },
                ]}
              />
            </Pressable>
          ))}
        </View>
      </View>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: "hidden",
  },
  flex: {
    flex: 1,
  },
  slide: {
    height: "100%",
    alignItems: "center",
  },
  slideInner: {
    flex: 1,
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    paddingHorizontal: 28,
    paddingBottom: 150,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  softText: {
    opacity: 0.82,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  lastPhoto: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  bottomWash: {
    opacity: 0.85,
  },
  brand: {
    fontWeight: "800",
    letterSpacing: -0.5,
    marginTop: 8,
  },
  title: {
    fontWeight: "800",
    letterSpacing: -0.3,
    textAlign: "center",
  },
  subtitle: {
    textAlign: "center",
    marginTop: 10,
    lineHeight: 23,
  },
  swipeHint: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 22,
  },
  hintText: {
    fontWeight: "600",
  },
  featureHint: {
    marginTop: 6,
    textAlign: "center",
  },
  featureList: {
    alignSelf: "stretch",
    marginTop: 22,
    gap: 12,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  featureIcon: {
    alignItems: "center",
    justifyContent: "center",
  },
  featureTitle: {
    fontWeight: "700",
  },
  featureText: {
    marginTop: 2,
  },
  nextButton: {
    borderRadius: 999,
  },
  buttonContent: {
    flexDirection: "row-reverse",
  },
  buttonLabel: {
    fontWeight: "700",
  },
  progressTrack: {
    position: "absolute",
    height: 4,
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: 4,
    borderRadius: 2,
  },
  skip: {
    position: "absolute",
    right: 12,
  },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingBottom: 28,
    paddingHorizontal: 28,
  },
  footerButton: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    minHeight: 54,
  },
  dots: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginTop: 20,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
