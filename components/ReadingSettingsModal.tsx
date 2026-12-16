import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Switch,
  StyleSheet,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Check, Minus, Plus, X } from 'lucide-react-native';
import {
  useTheme,
  MIN_FONT_SIZE,
  MAX_FONT_SIZE,
} from '@/contexts/ThemeContext';
import { BottomSheet } from '@/components/BottomSheet';
import {
  ARABIC_FONT_OPTIONS,
  getArabicFontFamily,
} from '@/constants/arabicFonts';
import { colors, spacing, borderRadius } from '@/constants/theme';

interface ReadingSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  showTranslationOption?: boolean;
  showLatinOption?: boolean;
  showViewModeOption?: boolean;
}

export function ReadingSettingsModal({
  visible,
  onClose,
  showTranslationOption = true,
  showLatinOption = false,
  showViewModeOption = false,
}: ReadingSettingsModalProps) {
  const {
    theme,
    fontSize,
    setFontSize,
    arabicFont,
    setArabicFont,
    showTranslation,
    setShowTranslation,
    showLatin,
    setShowLatin,
    quranViewMode,
    setQuranViewMode,
  } = useTheme();
  const themeColors = colors[theme];
  // Mode per halaman: ukuran huruf otomatis pas layar (seperti NU Online),
  // slider resize dimatikan, dan font dikunci ke LPMQ Kemenag.
  const mushafAutoFit = showViewModeOption && quranViewMode === 'page';
  const effectiveArabicFont = mushafAutoFit ? 'lpmq' : arabicFont;
  const previewFontFamily = getArabicFontFamily(effectiveArabicFont, 'regular');
  const previewText =
    effectiveArabicFont === 'lpmq'
      ? 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ'
      : 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';

  return (
    <BottomSheet visible={visible} onClose={onClose} style={{ maxHeight: '88%' }}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: themeColors.text }]}>
              Pengaturan Bacaan
            </Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Tutup pengaturan bacaan"
            >
              <X color={themeColors.textSecondary} size={20} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View
              style={[
                styles.previewBox,
                {
                  backgroundColor: themeColors.surface,
                  borderColor: themeColors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.previewArabic,
                  {
                    color: themeColors.text,
                    fontFamily: previewFontFamily,
                    fontSize: fontSize + 2,
                    lineHeight: Math.round((fontSize + 2) * 1.75),
                  },
                ]}
              >
                {previewText}
              </Text>
            </View>

            {showViewModeOption && (
              <Text style={[styles.modeHint, { color: themeColors.textSecondary }]}>
                Mode per halaman memakai mushaf 15 baris dengan pemenggalan baris
                mengikuti mushaf cetak. Ukuran huruf terkunci sama di semua
                halaman dan font terkunci LPMQ Kemenag, jadi slider & pilihan
                font dimatikan.
              </Text>
            )}

            <View style={styles.rowHeader}>
              <Text style={[styles.label, { color: themeColors.text }]}>
                Ukuran Huruf
              </Text>
              <Text style={[styles.valueText, { color: themeColors.primary }]}>
                {mushafAutoFit ? 'Otomatis' : `${fontSize} px`}
              </Text>
            </View>

            <View style={styles.sliderRow}>
              <TouchableOpacity
                onPress={() => setFontSize(fontSize - 2)}
                disabled={mushafAutoFit || fontSize <= MIN_FONT_SIZE}
                style={[
                  styles.stepBtn,
                  {
                    backgroundColor: themeColors.surface,
                    borderColor: themeColors.border,
                    opacity: mushafAutoFit || fontSize <= MIN_FONT_SIZE ? 0.4 : 1,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Perkecil ukuran huruf"
              >
                <Minus color={themeColors.text} size={18} />
              </TouchableOpacity>

              <Slider
                disabled={mushafAutoFit}
                style={styles.slider}
                minimumValue={MIN_FONT_SIZE}
                maximumValue={MAX_FONT_SIZE}
                step={1}
                value={fontSize}
                onValueChange={setFontSize}
                minimumTrackTintColor={themeColors.primary}
                maximumTrackTintColor={themeColors.border}
                thumbTintColor={themeColors.primary}
                accessibilityLabel="Atur ukuran huruf bacaan"
              />

              <TouchableOpacity
                onPress={() => setFontSize(fontSize + 2)}
                disabled={mushafAutoFit || fontSize >= MAX_FONT_SIZE}
                style={[
                  styles.stepBtn,
                  {
                    backgroundColor: themeColors.surface,
                    borderColor: themeColors.border,
                    opacity: mushafAutoFit || fontSize >= MAX_FONT_SIZE ? 0.4 : 1,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Perbesar ukuran huruf"
              >
                <Plus color={themeColors.text} size={18} />
              </TouchableOpacity>
            </View>

            <View style={styles.fontSection}>
              <Text style={[styles.label, { color: themeColors.text }]}>
                Jenis Font Arab
              </Text>
              {mushafAutoFit ? (
                <Text style={[styles.fontLockHint, { color: themeColors.textSecondary }]}>
                  Terkunci ke LPMQ Kemenag di tampilan Per Halaman.
                </Text>
              ) : null}
              <View style={styles.fontGrid}>
                {ARABIC_FONT_OPTIONS.map((option) => {
                  const selected = effectiveArabicFont === option.key;
                  const optionFamily = getArabicFontFamily(option.key, 'regular');
                  return (
                    <TouchableOpacity
                      key={option.key}
                      disabled={mushafAutoFit}
                      onPress={() => setArabicFont(option.key)}
                      activeOpacity={0.78}
                      accessibilityRole="button"
                      accessibilityState={{ selected, disabled: mushafAutoFit }}
                      accessibilityLabel={`Pilih font Arab ${option.label}`}
                      style={[
                        styles.fontCard,
                        {
                          backgroundColor: selected ? themeColors.calloutBg : themeColors.surface,
                          borderColor: selected ? themeColors.primary : themeColors.border,
                          opacity: mushafAutoFit ? 0.45 : 1,
                        },
                      ]}
                    >
                      <View style={styles.fontCardHeader}>
                        <Text
                          style={[
                            styles.fontName,
                            { color: selected ? themeColors.primary : themeColors.text },
                          ]}
                          numberOfLines={1}
                        >
                          {option.label}
                        </Text>
                        {selected && <Check color={themeColors.primary} size={14} />}
                      </View>
                      <Text
                        style={[
                          styles.fontPreview,
                          {
                            color: themeColors.text,
                            fontFamily: optionFamily,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {option.previewSample}
                      </Text>
                      <Text
                        style={[styles.fontDesc, { color: themeColors.textSecondary }]}
                        numberOfLines={1}
                      >
                        {option.description}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {showLatinOption && (
              <View style={[styles.toggleRow, { borderTopColor: themeColors.border }]}>
                <View style={styles.toggleLabelWrap}>
                  <Text style={[styles.toggleLabel, { color: themeColors.text }]}>
                    Tampilkan Teks Latin
                  </Text>
                  <Text style={[styles.toggleHint, { color: themeColors.textSecondary }]}>
                    Transliterasi di bawah teks Arab
                  </Text>
                </View>
                <Switch
                  value={showLatin}
                  onValueChange={setShowLatin}
                  trackColor={{ false: themeColors.border, true: themeColors.primary }}
                  thumbColor="#F8FAF9"
                />
              </View>
            )}

            {showTranslationOption && (
              <View style={[styles.toggleRow, { borderTopColor: themeColors.border }]}>
                <View style={styles.toggleLabelWrap}>
                  <Text style={[styles.toggleLabel, { color: themeColors.text }]}>
                    Tampilkan Terjemahan / Arti
                  </Text>
                  <Text style={[styles.toggleHint, { color: themeColors.textSecondary }]}>
                    Arti Bahasa Indonesia di bawah doa
                  </Text>
                </View>
                <Switch
                  value={showTranslation}
                  onValueChange={setShowTranslation}
                  trackColor={{ false: themeColors.border, true: themeColors.primary }}
                  thumbColor="#F8FAF9"
                />
              </View>
            )}
          {showViewModeOption && (
            <View style={[styles.toggleRow, { borderTopColor: themeColors.border }]}> 
              <View style={styles.toggleLabelWrap}>
                <Text style={[styles.toggleLabel, { color: themeColors.text }]}>
                  Tampilan Utama Al-Qur&apos;an
                </Text>
                <Text style={[styles.toggleHint, { color: themeColors.textSecondary }]}>
                  Pilih saat membuka surah dari daftar
                </Text>
              </View>
              <View style={[styles.segment, { borderColor: themeColors.border }]}>
                {([
                  { key: 'page', label: 'Per Halaman' },
                  { key: 'ayah', label: 'Per Ayat' },
                ] as const).map((option) => {
                  const selected = quranViewMode === option.key;
                  return (
                    <TouchableOpacity
                      key={option.key}
                      onPress={() => setQuranViewMode(option.key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      style={[
                        styles.segmentItem,
                        selected && { backgroundColor: themeColors.primary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          { color: selected ? themeColors.onPrimary : themeColors.textSecondary },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm + 2,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  closeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewBox: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginBottom: spacing.md,
    alignItems: 'center',
  },
  previewArabic: {
    textAlign: 'center',
    writingDirection: 'rtl',
  },
  fontLockHint: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: spacing.xs,
  },
  modeHint: {
    fontSize: 12,
    lineHeight: 17,
    marginBottom: spacing.md,
    marginTop: -spacing.xs,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
  },
  valueText: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slider: {
    flex: 1,
    height: 40,
  },
  fontSection: {
    marginBottom: spacing.md,
    gap: spacing.xs + 2,
  },
  fontGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
  },
  fontCard: {
    width: '48.5%',
    minHeight: 82,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 4,
    borderRadius: borderRadius.md,
    borderWidth: 1.2,
    justifyContent: 'space-between',
  },
  fontCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  fontName: {
    fontSize: 12.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  fontPreview: {
    fontSize: 17,
    lineHeight: 26,
    textAlign: 'right',
    writingDirection: 'rtl',
    marginVertical: 2,
  },
  fontDesc: {
    fontSize: 10.5,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm + 4,
    borderTopWidth: 1,
    gap: spacing.md,
  },
  toggleLabelWrap: {
    flex: 1,
  },
  toggleLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  toggleHint: {
    fontSize: 12,
    marginTop: 2,
  },
  segment: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: 2,
    gap: 2,
  },
  segmentItem: {
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 6,
    borderRadius: borderRadius.sm,
  },
  segmentText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
});
