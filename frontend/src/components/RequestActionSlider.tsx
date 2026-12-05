// -c requestActionSlider
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { colors, radii } from '@/styles/theme';
import { ICONS } from '@/utils/icons';

const DEFAULT_WIDTH = 304;
const MAX_WIDTH = 336;
const TRACK_THICKNESS = 22;
const BORDER_THICKNESS = TRACK_THICKNESS + 2;
const THUMB_SIZE = 36;
const ARC_RISE = 12;
const TOP_PADDING = 6;
const SEGMENT_COUNT = 57; // odd count so center index sits exactly at t = 0
const TRIGGER_THRESHOLD = 0.62;
const CURVE_SAMPLES = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];

const ACCEPT_GREEN = '#109E6B';
const REJECT_RED = colors.danger;

interface RGB {
  r: number;
  g: number;
  b: number;
}

const BASE_GREY: RGB = { r: 241, g: 241, b: 244 }; // super light neutral grey
const SOFT_RED_TIP: RGB = { r: 249, g: 200, b: 200 }; // soft light red shading
const SOFT_GREEN_TIP: RGB = { r: 193, g: 237, b: 218 }; // soft light green shading

const BORDER_GREY: RGB = { r: 229, g: 229, b: 234 };
const BORDER_RED_TIP: RGB = { r: 242, g: 175, b: 175 };
const BORDER_GREEN_TIP: RGB = { r: 162, g: 223, b: 196 };

function lerpColor(a: RGB, b: RGB, factor: number): string {
  const clamped = Math.max(0, Math.min(1, factor));
  const r = Math.round(a.r + (b.r - a.r) * clamped);
  const g = Math.round(a.g + (b.g - a.g) * clamped);
  const bVal = Math.round(a.b + (b.b - a.b) * clamped);
  return `rgb(${r}, ${g}, ${bVal})`;
}

function getBaseTrackColor(t: number): string {
  if (t < -0.22) {
    const k = Math.pow((-t - 0.22) / 0.78, 1.35);
    return lerpColor(BASE_GREY, SOFT_RED_TIP, k);
  }
  if (t > 0.22) {
    const k = Math.pow((t - 0.22) / 0.78, 1.35);
    return lerpColor(BASE_GREY, SOFT_GREEN_TIP, k);
  }
  return lerpColor(BASE_GREY, BASE_GREY, 0);
}

function getBorderTrackColor(t: number): string {
  if (t < -0.22) {
    const k = Math.pow((-t - 0.22) / 0.78, 1.35);
    return lerpColor(BORDER_GREY, BORDER_RED_TIP, k);
  }
  if (t > 0.22) {
    const k = Math.pow((t - 0.22) / 0.78, 1.35);
    return lerpColor(BORDER_GREY, BORDER_GREEN_TIP, k);
  }
  return lerpColor(BORDER_GREY, BORDER_GREY, 0);
}

function buildArcGeometry(containerWidth: number) {
  const safeWidth = Math.max(220, containerWidth);
  const halfChord = Math.max(84, (safeWidth - THUMB_SIZE - 8) / 2);
  const radius = (halfChord * halfChord + ARC_RISE * ARC_RISE) / (2 * ARC_RISE);
  const maxAngle = Math.asin(Math.min(0.99, halfChord / radius));
  const centerX = safeWidth / 2;
  const centerTopY = TOP_PADDING + THUMB_SIZE / 2;

  const pointAt = (t: number) => {
    const angle = t * maxAngle;
    return {
      dx: radius * Math.sin(angle),
      dy: radius * (1 - Math.cos(angle)),
    };
  };

  return {
    safeWidth,
    halfChord,
    centerX,
    centerTopY,
    pointAt,
  };
}

export interface RequestActionSliderProps {
  onAccept: () => void;
  onReject: () => void;
  isProcessing?: boolean;
  acceptLabel?: string;
  rejectLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function RequestActionSlider({
  onAccept,
  onReject,
  isProcessing = false,
  acceptLabel = 'Accept',
  rejectLabel = 'Decline',
  style,
}: RequestActionSliderProps) {
  const [containerWidth, setContainerWidth] = useState(DEFAULT_WIDTH);
  const [activeAction, setActiveAction] = useState<'accept' | 'reject' | null>(
    null
  );

  // Normalized arc position: -1 (reject end) .. 0 (center top) .. +1 (accept end)
  const progress = useRef(new Animated.Value(0)).current;
  const thumbScale = useRef(new Animated.Value(1)).current;
  const isTriggeredRef = useRef(false);

  const geometry = useMemo(
    () => buildArcGeometry(containerWidth),
    [containerWidth]
  );

  const halfChordRef = useRef(geometry.halfChord);
  halfChordRef.current = geometry.halfChord;

  const latestRef = useRef({
    onAccept,
    onReject,
    isProcessing,
  });
  latestRef.current = { onAccept, onReject, isProcessing };

  const animateThumbScale = (toValue: number) => {
    Animated.spring(thumbScale, {
      toValue,
      friction: 7,
      tension: 120,
      useNativeDriver: true,
    }).start();
  };

  const springToCenter = () => {
    animateThumbScale(1);
    Animated.spring(progress, {
      toValue: 0,
      friction: 7,
      tension: 75,
      useNativeDriver: true,
    }).start();
  };

  useEffect(() => {
    if (!isProcessing && isTriggeredRef.current) {
      isTriggeredRef.current = false;
      setActiveAction(null);
      springToCenter();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProcessing]);

  const commitAction = (direction: 'accept' | 'reject') => {
    if (isTriggeredRef.current || latestRef.current.isProcessing) return;
    isTriggeredRef.current = true;
    setActiveAction(direction);
    animateThumbScale(1);

    Animated.timing(progress, {
      toValue: direction === 'accept' ? 1 : -1,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      if (direction === 'accept') {
        latestRef.current.onAccept();
      } else {
        latestRef.current.onReject();
      }
    });
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () =>
          !latestRef.current.isProcessing && !isTriggeredRef.current,
        onMoveShouldSetPanResponder: (_, gesture) =>
          !latestRef.current.isProcessing &&
          !isTriggeredRef.current &&
          Math.abs(gesture.dx) > 4 &&
          Math.abs(gesture.dx) >= Math.abs(gesture.dy),
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          animateThumbScale(1.06);
        },
        onPanResponderMove: (_, gesture) => {
          const normalized = Math.max(
            -1,
            Math.min(1, gesture.dx / halfChordRef.current)
          );
          progress.setValue(normalized);
        },
        onPanResponderRelease: (_, gesture) => {
          const normalized = gesture.dx / halfChordRef.current;
          if (normalized >= TRIGGER_THRESHOLD) {
            commitAction('accept');
          } else if (normalized <= -TRIGGER_THRESHOLD) {
            commitAction('reject');
          } else {
            springToCenter();
          }
        },
        onPanResponderTerminate: () => {
          if (!isTriggeredRef.current) {
            springToCenter();
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    const measured = Math.round(event.nativeEvent.layout.width);
    if (measured > 0 && Math.abs(measured - containerWidth) > 2) {
      setContainerWidth(measured);
    }
  };

  const segments = useMemo(() => {
    return Array.from({ length: SEGMENT_COUNT }, (_, idx) => {
      const t = (idx / (SEGMENT_COUNT - 1)) * 2 - 1;
      const { dx, dy } = geometry.pointAt(t);
      return {
        key: idx,
        t,
        x: geometry.centerX + dx,
        y: geometry.centerTopY + dy,
        baseColor: getBaseTrackColor(t),
        borderColor: getBorderTrackColor(t),
      };
    });
  }, [geometry]);

  const thumbTranslateX = useMemo(
    () =>
      progress.interpolate({
        inputRange: CURVE_SAMPLES,
        outputRange: CURVE_SAMPLES.map((t) => geometry.pointAt(t).dx),
        extrapolate: 'clamp',
      }),
    [geometry, progress]
  );

  const thumbTranslateY = useMemo(
    () =>
      progress.interpolate({
        inputRange: CURVE_SAMPLES,
        outputRange: CURVE_SAMPLES.map((t) => geometry.pointAt(t).dy),
        extrapolate: 'clamp',
      }),
    [geometry, progress]
  );

  const acceptOpacity = progress.interpolate({
    inputRange: [0.05, 0.7],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const rejectOpacity = progress.interpolate({
    inputRange: [-0.7, -0.05],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const neutralOpacity = progress.interpolate({
    inputRange: [-0.45, 0, 0.45],
    outputRange: [0, 1, 0],
    extrapolate: 'clamp',
  });

  const leftTip = geometry.pointAt(-1);
  const rightTip = geometry.pointAt(1);
  const arcCanvasHeight =
    geometry.centerTopY + ARC_RISE + TRACK_THICKNESS / 2 + 24;

  return (
    <View style={[styles.container, style]} onLayout={handleLayout}>
      <View style={[styles.arcStage, { height: arcCanvasHeight }]}>
        {/* Delicate outer rim backing along the shallow arc */}
        {segments.map((seg) => (
          <View
            key={`b-${seg.key}`}
            pointerEvents="none"
            style={[
              styles.borderDot,
              {
                left: seg.x - BORDER_THICKNESS / 2,
                top: seg.y - BORDER_THICKNESS / 2,
                backgroundColor: seg.borderColor,
              },
            ]}
          />
        ))}

        {/* Super light grey arc track with soft red (left) & green (right) shaded ends */}
        {segments.map((seg) => (
          <View
            key={`f-${seg.key}`}
            pointerEvents="none"
            style={[
              styles.trackDot,
              {
                left: seg.x - TRACK_THICKNESS / 2,
                top: seg.y - TRACK_THICKNESS / 2,
                backgroundColor: seg.baseColor,
              },
            ]}
          />
        ))}

        {/* Live directional fill trail along the curve while sliding */}
        {segments.map((seg) => {
          if (Math.abs(seg.t) < 0.02) return null;

          const isRight = seg.t > 0;
          const fillOpacity = isRight
            ? progress.interpolate({
                inputRange: [Math.max(0, seg.t - 0.08), seg.t],
                outputRange: [0, 0.92],
                extrapolate: 'clamp',
              })
            : progress.interpolate({
                inputRange: [seg.t, Math.min(0, seg.t + 0.08)],
                outputRange: [0.92, 0],
                extrapolate: 'clamp',
              });

          return (
            <Animated.View
              key={`a-${seg.key}`}
              pointerEvents="none"
              style={[
                styles.trackDot,
                {
                  left: seg.x - TRACK_THICKNESS / 2,
                  top: seg.y - TRACK_THICKNESS / 2,
                  backgroundColor: isRight ? ACCEPT_GREEN : REJECT_RED,
                  opacity: fillOpacity,
                },
              ]}
            />
          );
        })}

        {/* Left endpoint (Decline — tappable accessible button fallback) */}
        <Pressable
          onPress={() => commitAction('reject')}
          disabled={isProcessing}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={rejectLabel}
          style={({ pressed }) => [
            styles.endpointHitbox,
            {
              left: geometry.centerX + leftTip.dx - 22,
              top: geometry.centerTopY + leftTip.dy - 22,
            },
            pressed && styles.endpointPressed,
          ]}
        >
          <Image
            source={ICONS.close}
            style={styles.rejectTipIcon}
            resizeMode="contain"
          />
        </Pressable>

        {/* Right endpoint (Accept — tappable accessible button fallback) */}
        <Pressable
          onPress={() => commitAction('accept')}
          disabled={isProcessing}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={acceptLabel}
          style={({ pressed }) => [
            styles.endpointHitbox,
            {
              left: geometry.centerX + rightTip.dx - 22,
              top: geometry.centerTopY + rightTip.dy - 22,
            },
            pressed && styles.endpointPressed,
          ]}
        >
          <Image
            source={ICONS.check}
            style={styles.acceptTipIcon}
            resizeMode="contain"
          />
        </Pressable>

        {/* Subtle end labels beneath the arc tips */}
        <Text
          selectable={false}
          style={[
            styles.endLabel,
            styles.declineLabel,
            {
              left: Math.max(0, geometry.centerX + leftTip.dx - 28),
              top: geometry.centerTopY + leftTip.dy + TRACK_THICKNESS / 2 + 6,
            },
          ]}
        >
          {rejectLabel}
        </Text>

        <Text
          selectable={false}
          style={[
            styles.endLabel,
            styles.acceptLabel,
            {
              left: Math.min(
                geometry.safeWidth - 56,
                geometry.centerX + rightTip.dx - 28
              ),
              top: geometry.centerTopY + rightTip.dy + TRACK_THICKNESS / 2 + 6,
            },
          ]}
        >
          {acceptLabel}
        </Text>

        {/* Tactile floating thumb that glides along the curved arc */}
        <Animated.View
          {...panResponder.panHandlers}
          style={[
            styles.thumb,
            {
              left: geometry.centerX - THUMB_SIZE / 2,
              top: geometry.centerTopY - THUMB_SIZE / 2,
              transform: [
                { translateX: thumbTranslateX },
                { translateY: thumbTranslateY },
                { scale: thumbScale },
              ],
            },
          ]}
          accessibilityLabel="Slide left along the arc to decline or right to accept"
        >
          {/* Rest state: minimalist 3-bar grip */}
          <Animated.View
            pointerEvents="none"
            style={[styles.thumbLayer, { opacity: neutralOpacity }]}
          >
            <View style={styles.gripBars}>
              <View style={[styles.gripBar, styles.gripBarShort]} />
              <View style={[styles.gripBar, styles.gripBarTall]} />
              <View style={[styles.gripBar, styles.gripBarShort]} />
            </View>
          </Animated.View>

          {/* Decline active state */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.thumbLayer,
              styles.thumbRejectLayer,
              { opacity: rejectOpacity },
            ]}
          >
            {isProcessing && activeAction === 'reject' ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Image
                source={ICONS.close}
                style={styles.thumbActiveIcon}
                resizeMode="contain"
              />
            )}
          </Animated.View>

          {/* Accept active state */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.thumbLayer,
              styles.thumbAcceptLayer,
              { opacity: acceptOpacity },
            ]}
          >
            {isProcessing && activeAction === 'accept' ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Image
                source={ICONS.check}
                style={styles.thumbActiveIcon}
                resizeMode="contain"
              />
            )}
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    alignSelf: 'center',
  },
  arcStage: {
    width: '100%',
    position: 'relative',
  },
  borderDot: {
    position: 'absolute',
    width: BORDER_THICKNESS,
    height: BORDER_THICKNESS,
    borderRadius: BORDER_THICKNESS / 2,
  },
  trackDot: {
    position: 'absolute',
    width: TRACK_THICKNESS,
    height: TRACK_THICKNESS,
    borderRadius: TRACK_THICKNESS / 2,
  },
  endpointHitbox: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  endpointPressed: {
    opacity: 0.65,
  },
  rejectTipIcon: {
    width: 11,
    height: 11,
    tintColor: '#C94444',
  },
  acceptTipIcon: {
    width: 13,
    height: 13,
    tintColor: '#0E8B5F',
  },
  endLabel: {
    position: 'absolute',
    width: 56,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  declineLabel: {
    color: '#C76868',
  },
  acceptLabel: {
    color: '#2F8F6B',
  },
  thumb: {
    position: 'absolute',
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E5E4EA',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
    shadowColor: '#171719',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 4,
  },
  thumbLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gripBars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  gripBar: {
    width: 2.2,
    borderRadius: 2,
    backgroundColor: '#76757E',
  },
  gripBarShort: {
    height: 8,
    opacity: 0.4,
  },
  gripBarTall: {
    height: 13,
    opacity: 0.8,
  },
  thumbRejectLayer: {
    backgroundColor: REJECT_RED,
  },
  thumbAcceptLayer: {
    backgroundColor: ACCEPT_GREEN,
  },
  thumbActiveIcon: {
    width: 14,
    height: 14,
    tintColor: colors.white,
  },
});
