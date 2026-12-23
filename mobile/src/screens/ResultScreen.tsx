import React from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Linking,
  Dimensions,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/Feather';
import { RootStackParamList } from '../types/navigation';
import theme from '../utils/theme';

type Props = NativeStackScreenProps<RootStackParamList, 'Result'>;

const { width } = Dimensions.get('window');

const CONFIDENCE = {
  high: { label: 'High confidence', color: theme.colors.success, bg: '#E8F5E9' },
  medium: { label: 'Medium confidence', color: theme.colors.warningDark, bg: '#FFF3E0' },
  low: { label: 'Low confidence', color: theme.colors.error, bg: '#FFEBEE' },
};

function UseList({ title, icon, items }: { title: string; icon: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Icon name={icon} size={18} color={theme.colors.primary} />
        <Text style={styles.cardTitle}>{title}</Text>
      </View>
      {items.map(item => (
        <View key={item} style={styles.bulletRow}>
          <View style={styles.bullet} />
          <Text style={styles.bodyText}>{item}</Text>
        </View>
      ))}
    </View>
  );
}

export default function ResultScreen({ navigation, route }: Props) {
  const { result, imageUri } = route.params;
  const { plant, dataset_match: match } = result;
  const confidence = CONFIDENCE[plant.confidence];

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#1B4332" />
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#1B4332', '#2D5A41', '#40916C']} style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel="Back"
          >
            <Icon name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Identification Result</Text>
          <View style={{ width: 24 }} />
        </LinearGradient>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <Image source={{ uri: imageUri }} style={styles.photo} />

          {result.identified ? (
            <>
              <View style={styles.card}>
                <Text style={styles.commonName}>{plant.common_name ?? plant.species}</Text>
                {plant.species && <Text style={styles.species}>{plant.species}</Text>}
                <View style={styles.chipRow}>
                  {plant.family && (
                    <View style={styles.chip}>
                      <Text style={styles.chipText}>Family: {plant.family}</Text>
                    </View>
                  )}
                  <View style={[styles.chip, { backgroundColor: confidence.bg }]}>
                    <Text style={[styles.chipText, { color: confidence.color }]}>{confidence.label}</Text>
                  </View>
                </View>
                {plant.confidence === 'low' && (
                  <Text style={styles.warningText}>
                    This identification is uncertain. Try a closer, well-lit photo of a single leaf.
                  </Text>
                )}
              </View>

              {plant.region && (
                <View style={styles.card}>
                  <View style={styles.cardHeader}>
                    <Icon name="map-pin" size={18} color={theme.colors.primary} />
                    <Text style={styles.cardTitle}>Region</Text>
                  </View>
                  <Text style={styles.bodyText}>{plant.region}</Text>
                </View>
              )}

              <UseList title="Medicinal Uses" icon="heart" items={plant.medicinal_uses} />
              <UseList title="Herbal Uses" icon="feather" items={plant.herbal_uses} />
              <UseList title="Ayurvedic Uses" icon="sun" items={plant.ayurvedic_uses} />

              {match && (
                <View style={[styles.card, styles.datasetCard]}>
                  <View style={styles.cardHeader}>
                    <Icon name="book-open" size={18} color={theme.colors.primary} />
                    <Text style={styles.cardTitle}>From the MedBotanica Dataset</Text>
                  </View>
                  {match.captions.map(caption => (
                    <View key={caption} style={styles.bulletRow}>
                      <View style={styles.bullet} />
                      <Text style={styles.bodyText}>{caption}</Text>
                    </View>
                  ))}
                  {match.source_urls.length > 0 && (
                    <>
                      <Text style={styles.sourcesLabel}>Sources</Text>
                      {match.source_urls.map(url => (
                        <TouchableOpacity key={url} onPress={() => Linking.openURL(url)}>
                          <Text style={styles.link} numberOfLines={1}>
                            {url.replace(/^https?:\/\/(www\.)?/, '')}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </>
                  )}
                </View>
              )}
            </>
          ) : (
            <View style={[styles.card, styles.notFound]}>
              <Icon name="alert-circle" size={40} color={theme.colors.warning} />
              <Text style={styles.notFoundTitle}>No plant recognised</Text>
              <Text style={[styles.bodyText, styles.center]}>
                We couldn't find a plant leaf in this photo. Fill the frame with a single leaf in good light and try again.
              </Text>
            </View>
          )}

          <TouchableOpacity style={styles.scanButton} onPress={() => navigation.goBack()} activeOpacity={0.9}>
            <LinearGradient colors={['#27AE60', '#2ECC71']} style={styles.scanGradient}>
              <Icon name="camera" size={20} color="#fff" />
              <Text style={styles.scanText}>Scan Another Leaf</Text>
            </LinearGradient>
          </TouchableOpacity>

          <Text style={styles.disclaimer}>
            For information only. Consult a qualified practitioner before using any plant medicinally.
          </Text>
        </ScrollView>
      </SafeAreaView>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FDF9' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#fff' },
  content: { padding: 20, paddingBottom: 40, gap: 16 },
  photo: { width: width - 40, height: (width - 40) * 0.75, borderRadius: 20, resizeMode: 'cover' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E8F5E8',
    gap: 10,
    ...theme.shadows.sm,
  },
  datasetCard: { backgroundColor: theme.colors.accentLight },
  commonName: { fontSize: 26, fontWeight: '700', color: theme.colors.textPrimary },
  species: { fontSize: 16, fontStyle: 'italic', color: theme.colors.textSecondary, marginTop: -6 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: theme.colors.accentLight, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontSize: 13, fontWeight: '600', color: theme.colors.primary },
  warningText: { fontSize: 13, color: theme.colors.warningDark, lineHeight: 19 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: theme.colors.textPrimary },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: theme.colors.primaryLight, marginTop: 8 },
  bodyText: { flex: 1, fontSize: 15, lineHeight: 22, color: theme.colors.textSecondary },
  sourcesLabel: { fontSize: 13, fontWeight: '700', color: theme.colors.textPrimary, marginTop: 6 },
  link: { fontSize: 13, color: theme.colors.info, textDecorationLine: 'underline' },
  notFound: { alignItems: 'center', paddingVertical: 30 },
  notFoundTitle: { fontSize: 20, fontWeight: '700', color: theme.colors.textPrimary },
  center: { textAlign: 'center', flex: 0 },
  scanButton: { borderRadius: 20, overflow: 'hidden', ...theme.shadows.md },
  scanGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 18 },
  scanText: { fontSize: 17, fontWeight: '700', color: '#fff' },
  disclaimer: { fontSize: 12, color: theme.colors.textTertiary, textAlign: 'center', lineHeight: 17 },
});
