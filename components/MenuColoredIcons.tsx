import React from 'react';
import { Image } from 'react-native';
import Svg, {
  Path,
  Rect,
  Circle,
  G,
  Defs,
  LinearGradient as SvgLinearGradient,
  Stop,
} from 'react-native-svg';

const KASAN_LOGO = require('@/assets/images/logo-kasan.png');

interface IconProps {
  size?: number;
}

/**
 * 1. Web Kasan Icon
 * Logo resmi Keluarga Alumni Santri An-Nidhomiyyah (KASAN) Tuban
 */
export const WebKasanMenuIcon: React.FC<IconProps> = ({ size = 42 }) => {
  return (
    <Image
      source={KASAN_LOGO}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      resizeMode="contain"
      accessibilityLabel="Logo Web Kasan"
    />
  );
};

/**
 * 2. Maulid Icon
 * Desain: kitab maulid bersampul hijau zamrud dengan ornamen bintang delapan
 * emas (۞) dan bulan sabit kecil — beda siluet dari mushaf Al-Qur'an.
 */
export const MaulidMenuIcon: React.FC<IconProps> = ({ size = 42 }) => {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      <Defs>
        <SvgLinearGradient id="maulidCoverGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#059669" />
          <Stop offset="100%" stopColor="#064E3B" />
        </SvgLinearGradient>
        <SvgLinearGradient id="maulidGoldGrad" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0%" stopColor="#FDE047" />
          <Stop offset="100%" stopColor="#B45309" />
        </SvgLinearGradient>
      </Defs>

      {/* Sisi tebal sampul */}
      <Rect x="18" y="15" width="33" height="39" rx="6" fill="#022C22" />
      {/* Sampul depan */}
      <Rect x="13" y="11" width="33" height="39" rx="6" fill="url(#maulidCoverGrad)" />
      {/* Punggung kitab */}
      <Rect x="13" y="11" width="6" height="39" rx="3" fill="#042F2E" />
      {/* Bingkai emas */}
      <Rect
        x="23"
        y="16"
        width="18"
        height="29"
        rx="3"
        fill="none"
        stroke="url(#maulidGoldGrad)"
        strokeWidth="1.5"
      />
      {/* Ornamen bintang delapan ۞ */}
      <Path
        d="M32 21.5 L35.2 27 L40.7 30.5 L35.2 34 L32 39.5 L28.8 34 L23.3 30.5 L28.8 27 Z"
        fill="url(#maulidGoldGrad)"
      />
      <Circle cx="32" cy="30.5" r="2.3" fill="#FFFBEB" />
      {/* Bulan sabit kecil di atas ornamen */}
      <G transform="translate(26.5,12.5) scale(0.45)">
        <Path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" fill="url(#maulidGoldGrad)" />
      </G>
      {/* Pita pembatas */}
      <Path d="M38 50 V59 L40.6 56.8 L43.2 59 V50 Z" fill="#B91C1C" />
    </Svg>
  );
};
