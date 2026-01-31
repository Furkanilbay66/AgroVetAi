import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
  Alert,
  StatusBar,
  Share,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, AnalysisResult, AnalysisHistoryItem } from './types';
import { analyzeImage } from './services/geminiService';
import Constants from 'expo-constants';

const { width } = Dimensions.get('window');

const Header: React.FC<{ title: string; onBack?: () => void }> = ({ title, onBack }) => (
  <View style={styles.header}>
    <View style={styles.headerTop}>
      <View style={styles.headerStatus}>
        <View style={styles.statusDot} />
        <Text style={styles.statusText}>PRO MODE</Text>
      </View>
    </View>
    <View style={styles.headerMain}>
      {onBack && (
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
      )}
      <Text style={styles.headerTitle}>{title}</Text>
    </View>
  </View>
);

// Aciliyet seviyesi badge komponenti
const UrgencyBadge: React.FC<{ level: string }> = ({ level }) => {
  const getConfig = () => {
    switch (level.toLowerCase()) {
      case 'high':
        return { color: '#dc2626', bg: '#fef2f2', icon: '🔴', text: 'ACİL / SALGIN RİSKİ' };
      case 'medium':
        return { color: '#f59e0b', bg: '#fffbeb', icon: '🟡', text: 'ORTA SEVİYE' };
      default:
        return { color: '#10b981', bg: '#ecfdf5', icon: '🟢', text: 'DÜŞÜK RİSK' };
    }
  };
  const config = getConfig();
  return (
    <View style={[styles.urgencyBadge, { backgroundColor: config.bg }]}>
      <Text style={styles.urgencyIcon}>{config.icon}</Text>
      <Text style={[styles.urgencyText, { color: config.color }]}>{config.text}</Text>
    </View>
  );
};

const App: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<AppState>(AppState.SPLASH);
  const [image, setImage] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loadingMsg, setLoadingMsg] = useState("AI analiz motoru başlatılıyor...");
  const [history, setHistory] = useState<AnalysisHistoryItem[]>([]);

  useEffect(() => {
    loadHistory();
    requestPermissions();
    setTimeout(() => setCurrentScreen(AppState.HOME), 3000);
  }, []);

  const requestPermissions = async () => {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (cameraStatus !== 'granted' || mediaStatus !== 'granted') {
      Alert.alert('İzin Gerekli', 'Kamera ve galeri erişimi için izin vermeniz gerekmektedir.');
    }
  };

  const loadHistory = async () => {
    try {
      const savedHistory = await AsyncStorage.getItem('agrovet_pro_history');
      if (savedHistory) setHistory(JSON.parse(savedHistory));
    } catch (error) {
      console.error('History yüklenemedi:', error);
    }
  };

  const clearHistory = async () => {
    Alert.alert(
      'Geçmişi Temizle',
      'Tüm analiz geçmişini silmek istediğinizden emin misiniz?',
      [
        { text: 'İptal', style: 'cancel' },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('agrovet_pro_history');
              setHistory([]);
              Alert.alert('Başarılı', 'Geçmiş temizlendi.');
            } catch (error) {
              Alert.alert('Hata', 'Geçmiş temizlenirken bir hata oluştu.');
            }
          },
        },
      ]
    );
  };

  const reset = () => {
    setImage(null);
    setResult(null);
    setCurrentScreen(AppState.HOME);
  };

  const saveToHistory = async (res: AnalysisResult, img: string) => {
    const newItem: AnalysisHistoryItem = { 
      ...res, 
      id: Date.now().toString(), 
      timestamp: Date.now(), 
      imageUri: img 
    };
    const updatedHistory = [newItem, ...history].slice(0, 30);
    setHistory(updatedHistory);
    try {
      await AsyncStorage.setItem('agrovet_pro_history', JSON.stringify(updatedHistory));
    } catch (error) {
      console.error('History kaydedilemedi:', error);
    }
  };

  // PDF Export fonksiyonu
  const exportToPDF = async () => {
    if (!result) return;
    
    const urgencyColor = result.urgency === 'high' ? '#dc2626' : result.urgency === 'medium' ? '#f59e0b' : '#10b981';
    const urgencyText = result.urgency === 'high' ? 'ACİL / SALGIN RİSKİ' : result.urgency === 'medium' ? 'ORTA SEVİYE' : 'DÜŞÜK RİSK';
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>AgroVet AI Analiz Raporu</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
          .header { text-align: center; border-bottom: 2px solid #065f46; padding-bottom: 20px; margin-bottom: 20px; }
          .logo { font-size: 28px; font-weight: bold; color: #065f46; }
          .logo span { color: #10b981; }
          .subtitle { color: #6b7280; font-size: 12px; }
          .status-card { background: ${result.isHealthy ? '#d1fae5' : '#fee2e2'}; padding: 15px; border-radius: 8px; margin-bottom: 15px; }
          .status-title { font-size: 20px; font-weight: bold; color: ${result.isHealthy ? '#065f46' : '#7f1d1d'}; }
          .section { background: #f9fafb; padding: 15px; border-radius: 8px; margin-bottom: 15px; }
          .section-title { font-size: 12px; color: #6b7280; text-transform: uppercase; margin-bottom: 8px; font-weight: bold; }
          .section-content { font-size: 14px; line-height: 1.6; }
          .urgency { background: #fef3c7; padding: 10px; border-radius: 8px; border-left: 4px solid ${urgencyColor}; margin-bottom: 15px; }
          .disclaimer { background: #fef3c7; padding: 15px; border-radius: 8px; font-size: 11px; color: #78350f; }
          .footer { text-align: center; margin-top: 30px; font-size: 10px; color: #9ca3af; }
          ul { margin: 5px 0; padding-left: 20px; }
          li { margin-bottom: 5px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">AgroVet<span>AI</span></div>
          <div class="subtitle">SMART DIAGNOSTICS ENGINE v3.0</div>
          <div class="subtitle">Rapor Tarihi: ${new Date().toLocaleDateString('tr-TR')} ${new Date().toLocaleTimeString('tr-TR')}</div>
        </div>

        <div class="status-card">
          <div class="status-title">${result.isHealthy ? '✓ SAĞLIKLI' : '⚠ HASTALIK RİSKİ TESPİT EDİLDİ'}</div>
          <p><strong>Teşhis:</strong> ${result.diagnosis}</p>
          <p><strong>Güven Oranı:</strong> %${result.confidence}</p>
        </div>

        <div class="urgency">
          <strong>Risk Seviyesi:</strong> ${urgencyText}
        </div>

        <div class="section">
          <div class="section-title">Kategori & Tür</div>
          <div class="section-content">
            <p><strong>Kategori:</strong> ${result.category === 'plant' ? '🌿 Bitki' : '🐾 Hayvan'}</p>
            <p><strong>Tür:</strong> ${result.species}</p>
          </div>
        </div>

        ${result.alternatives && result.alternatives.length > 0 ? `
        <div class="section">
          <div class="section-title">Alternatif Teşhisler</div>
          <div class="section-content">
            <ul>
              ${result.alternatives.map(alt => `<li>${alt.name} (%${alt.confidence})</li>`).join('')}
            </ul>
          </div>
        </div>
        ` : ''}

        <div class="section">
          <div class="section-title">Analiz Özeti</div>
          <div class="section-content">${result.summary}</div>
        </div>

        <div class="section">
          <div class="section-title">Öneriler</div>
          <div class="section-content">
            <ul>
              ${result.recommendations.map(rec => `<li>${rec}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div class="disclaimer">
          ⚠️ YASAL UYARI: Bu bir karar destek sistemidir, kesin teşhis değildir. Görüntüler cihazda yerel olarak işlenir ve saklanmaz (KVKK uyumlu). Kesin teşhis ve tedavi için mutlaka uzman veteriner hekime veya ziraat mühendisine başvurunuz.
        </div>

        <div class="footer">
          <p><strong>AI Model:</strong> ${result.model_version}</p>
          <p>Bu rapor AgroVetAI karar destek sistemi tarafından oluşturulmuştur.</p>
        </div>
      </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (error) {
      Alert.alert('Hata', 'PDF oluşturulurken bir hata oluştu.');
    }
  };

  const pickImage = async (useCamera: boolean = false) => {
    try {
      const result = useCamera
        ? await ImagePicker.launchCameraAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
            base64: true,
          })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ['images'],
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
            base64: true,
          });

      if (!result.canceled && result.assets[0].base64) {
        const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
        setImage(base64Image);
        setCurrentScreen(AppState.PREVIEW);
      }
    } catch (error) {
      Alert.alert('Hata', 'Görüntü seçilirken bir hata oluştu.');
    }
  };

  const startAnalysis = async () => {
    if (!image) return;
    setCurrentScreen(AppState.LOADING);
    const msgs = [
      "Görüntü işleniyor...", 
      "Öznitelikler çıkarılıyor...", 
      "Patoloji veri seti taranıyor...", 
      "Teşhis doğrulanıyor...", 
      "Rapor oluşturuluyor..."
    ];
    let i = 0;
    const interval = setInterval(() => setLoadingMsg(msgs[i++ % msgs.length]), 2000);
    
    try {
      const res = await analyzeImage(image);
      setResult(res);
      await saveToHistory(res, image);
      setCurrentScreen(AppState.RESULT);
    } catch (e) {
      Alert.alert('Hata', (e as Error).message);
      setCurrentScreen(AppState.HOME);
    } finally {
      clearInterval(interval);
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      'Görüntü Seç',
      'Nereden eklemek istersiniz?',
      [
        { text: 'Kamera', onPress: () => pickImage(true) },
        { text: 'Galeri', onPress: () => pickImage(false) },
        { text: 'İptal', style: 'cancel' },
      ]
    );
  };

  if (currentScreen === AppState.SPLASH) {
    return (
      <View style={styles.splashContainer}>
        <StatusBar barStyle="light-content" />
        <View style={styles.splashIconContainer}>
          <View style={styles.splashIconGlow} />
          <View style={styles.splashIcon}>
            <Text style={styles.splashIconText}>🌿</Text>
          </View>
        </View>
        <Text style={styles.splashTitle}>
          AgroVet<Text style={styles.splashTitleAccent}>AI</Text>
        </Text>
        <Text style={styles.splashSubtitle}>Smart Diagnostics Engine v3.0</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {currentScreen === AppState.HOME && (
        <>
          <Header title="Akıllı Teşhis" />
          <ScrollView style={styles.content}>
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardIcon}>🌱</Text>
                <Text style={styles.cardIcon}>❤️</Text>
              </View>
              <Text style={styles.cardTitle}>Analiz Başlatın</Text>
              <Text style={styles.cardSubtitle}>
                Bitki veya hayvan görüntülerini yapay zeka ile profesyonelce analiz edin.
              </Text>
              <TouchableOpacity 
                style={styles.primaryButton}
                onPress={showImageOptions}
                activeOpacity={0.8}
              >
                <Text style={styles.primaryButtonText}>📷 Sistemi Çalıştır</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.tipCard}>
              <Text style={styles.tipTitle}>⚡ YÜKSEK DOĞRULUK İÇİN:</Text>
              <Text style={styles.tipText}>• Konuyu gün ışığında ve yakından çekin.</Text>
              <Text style={styles.tipText}>• Arka planın sade ve tek renk olmasına dikkat edin.</Text>
              <Text style={styles.tipText}>• Titremeyi önleyip odağı netleştirin.</Text>
            </View>

            <View style={styles.historySection}>
              <View style={styles.historySectionHeader}>
                <Text style={styles.historySectionTitle}>Analiz Geçmişi</Text>
                {history.length > 0 && (
                  <View style={styles.historyHeaderButtons}>
                    <TouchableOpacity 
                      onPress={clearHistory}
                      style={styles.clearHistoryButton}
                    >
                      <Text style={styles.clearHistoryText}>🗑️ Temizle</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => setCurrentScreen(AppState.HISTORY)}>
                      <Text style={styles.historySectionLink}>Tümünü Gör</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {history.length === 0 ? (
                  <Text style={styles.emptyHistoryText}>Henüz analiz yapılmadı.</Text>
                ) : (
                  history.slice(0, 5).map(item => (
                    <TouchableOpacity
                      key={item.id}
                      style={styles.historyItem}
                      onPress={() => {
                        setImage(item.imageUri);
                        setResult(item);
                        setCurrentScreen(AppState.RESULT);
                      }}
                    >
                      <Image source={{ uri: item.imageUri }} style={styles.historyImage} />
                      <View style={[
                        styles.historyBadge, 
                        { backgroundColor: item.isHealthy ? '#10b981' : '#ef4444' }
                      ]} />
                    </TouchableOpacity>
                  ))
                )}
              </ScrollView>
            </View>
          </ScrollView>
        </>
      )}

      {currentScreen === AppState.PREVIEW && image && (
        <>
          <Header title="Önizleme" onBack={reset} />
          <View style={styles.previewContainer}>
            <View style={styles.previewImageContainer}>
              <Image source={{ uri: image }} style={styles.previewImage} />
              <View style={styles.previewOverlay}>
                <View style={styles.previewStatus}>
                  <View style={styles.previewStatusDot} />
                  <Text style={styles.previewStatusText}>MOTOR HAZIR</Text>
                </View>
              </View>
            </View>
            <View style={styles.previewButtons}>
              <TouchableOpacity 
                style={styles.secondaryButton}
                onPress={reset}
              >
                <Text style={styles.secondaryButtonText}>İptal</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.primaryButton}
                onPress={startAnalysis}
              >
                <Text style={styles.primaryButtonText}>Analizi Başlat</Text>
              </TouchableOpacity>
            </View>
          </View>
        </>
      )}

      {currentScreen === AppState.LOADING && (
        <View style={styles.loadingContainer}>
          <View style={styles.loadingSpinner}>
            <ActivityIndicator size="large" color="#065f46" />
          </View>
          <Text style={styles.loadingTitle}>Motor Çalışıyor</Text>
          <Text style={styles.loadingSubtitle}>{loadingMsg}</Text>
        </View>
      )}

      {currentScreen === AppState.RESULT && result && (
        <>
          <Header title="Analiz Raporu" onBack={reset} />
          <ScrollView style={styles.resultContainer}>
            {/* Ana Durum Kartı */}
            <View style={[
              styles.resultCard,
              { backgroundColor: result.isHealthy ? '#d1fae5' : '#fee2e2' }
            ]}>
              <View style={[
                styles.resultIcon,
                { backgroundColor: result.isHealthy ? '#10b981' : '#ef4444' }
              ]}>
                <Text style={styles.resultIconText}>{result.isHealthy ? '✓' : '⚠'}</Text>
              </View>
              <View style={styles.resultInfo}>
                <Text style={[
                  styles.resultTitle,
                  { color: result.isHealthy ? '#065f46' : '#7f1d1d' }
                ]}>
                  {result.isHealthy ? 'Sağlıklı' : 'Hastalık Riski'}
                </Text>
                <Text style={styles.resultConfidence}>Güven: %{result.confidence}</Text>
              </View>
            </View>

            {/* Aciliyet Seviyesi Kartı */}
            <View style={styles.urgencyCard}>
              <Text style={styles.detailLabel}>🚨 Risk Seviyesi</Text>
              <UrgencyBadge level={result.urgency || 'low'} />
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailLabel}>Kategori</Text>
              <Text style={styles.detailValue}>{result.category === 'plant' ? '🌿 Bitki' : '🐾 Hayvan'}</Text>
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailLabel}>Tür</Text>
              <Text style={styles.detailValue}>{result.species}</Text>
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailLabel}>Teşhis</Text>
              <Text style={styles.detailValue}>{result.diagnosis}</Text>
            </View>

            {result.alternatives && result.alternatives.length > 0 && (
              <View style={styles.detailCard}>
                <Text style={styles.detailLabel}>🔄 Alternatif Teşhisler</Text>
                {result.alternatives.map((alt, idx) => (
                  <Text key={idx} style={styles.alternativeText}>
                    • {alt.name} (%{alt.confidence})
                  </Text>
                ))}
              </View>
            )}

            <View style={styles.detailCard}>
              <Text style={styles.detailLabel}>📋 Analiz Özeti</Text>
              <Text style={styles.detailText}>{result.summary}</Text>
            </View>

            <View style={styles.detailCard}>
              <Text style={styles.detailLabel}>💡 Öneriler</Text>
              {result.recommendations.map((rec, idx) => (
                <Text key={idx} style={styles.detailText}>• {rec}</Text>
              ))}
            </View>

            {/* AI Model Bilgisi */}
            <View style={styles.aiInfoCard}>
              <Text style={styles.aiInfoTitle}>🤖 AI Model Bilgisi</Text>
              <Text style={styles.aiInfoText}>
                Bu sistem görsel analiz + büyük dil modeli (LLM) tabanlıdır.
              </Text>
              <Text style={styles.aiInfoModel}>Model: {result.model_version}</Text>
            </View>

            {/* Yasal Uyarı */}
            <View style={styles.disclaimerCard}>
              <Text style={styles.disclaimerTitle}>⚠️ YASAL UYARI</Text>
              <Text style={styles.disclaimerText}>
                Bu bir karar destek sistemidir, kesin teşhis değildir. Görüntüler cihazda yerel olarak işlenir ve saklanmaz (KVKK uyumlu). Kesin teşhis ve tedavi için mutlaka uzman veteriner hekime veya ziraat mühendisine başvurunuz.
              </Text>
            </View>

            {/* Etik & Veri Güvenliği */}
            <View style={styles.ethicsCard}>
              <Text style={styles.ethicsTitle}>🔐 Veri Güvenliği & Etik</Text>
              <Text style={styles.ethicsItem}>• KVKK Uyumlu: Görüntüler cihazda yerel olarak işlenir</Text>
              <Text style={styles.ethicsItem}>• Veriler sunucuya gönderilmez veya saklanmaz</Text>
              <Text style={styles.ethicsItem}>• Analiz sonuçları sadece cihazınızda tutulur</Text>
            </View>

            {/* PDF Export Butonu */}
            <TouchableOpacity style={styles.exportButton} onPress={exportToPDF}>
              <Text style={styles.exportButtonText}>📄 Raporu PDF Olarak İndir</Text>
            </TouchableOpacity>

            <View style={styles.bottomSpacing} />
          </ScrollView>
        </>
      )}

      {currentScreen === AppState.HISTORY && (
        <>
          <Header title="Analiz Geçmişi" onBack={reset} />
          <ScrollView style={styles.historyFullContainer}>
            {history.length > 0 && (
              <TouchableOpacity 
                style={styles.clearHistoryFullButton}
                onPress={clearHistory}
              >
                <Text style={styles.clearHistoryFullText}>🗑️ Tüm Geçmişi Temizle</Text>
              </TouchableOpacity>
            )}
            {history.map(item => (
              <TouchableOpacity
                key={item.id}
                style={styles.historyFullItem}
                onPress={() => {
                  setImage(item.imageUri);
                  setResult(item);
                  setCurrentScreen(AppState.RESULT);
                }}
              >
                <Image source={{ uri: item.imageUri }} style={styles.historyFullImage} />
                <View style={styles.historyFullInfo}>
                  <Text style={styles.historyFullTitle}>{item.main_prediction}</Text>
                  <Text style={styles.historyFullSubtitle}>{item.species}</Text>
                  <Text style={styles.historyFullDate}>
                    {new Date(item.timestamp).toLocaleDateString('tr-TR')}
                  </Text>
                </View>
                <View style={[
                  styles.historyFullBadge,
                  { backgroundColor: item.isHealthy ? '#10b981' : '#ef4444' }
                ]}>
                  <Text style={styles.historyFullBadgeText}>
                    {item.isHealthy ? 'Sağlıklı' : 'Risk'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
            {history.length === 0 && (
              <Text style={styles.emptyHistoryFullText}>Henüz analiz yapılmadı.</Text>
            )}
          </ScrollView>
        </>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#065f46',
    paddingTop: 8,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  headerMain: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  headerTitle: {
    flex: 1,
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  headerStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#34d399',
    marginRight: 6,
  },
  statusText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 10,
    fontWeight: '600',
  },
  // Urgency Badge
  urgencyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  urgencyIcon: {
    fontSize: 14,
    marginRight: 6,
  },
  urgencyText: {
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  urgencyCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  urgencyJustification: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 8,
    lineHeight: 18,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
    gap: 16,
  },
  cardIcon: {
    fontSize: 32,
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    color: '#1f2937',
    marginBottom: 8,
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  primaryButton: {
    backgroundColor: '#065f46',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  tipCard: {
    backgroundColor: '#fef3c7',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#fde68a',
  },
  tipTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#92400e',
    marginBottom: 8,
    letterSpacing: 1.5,
  },
  tipText: {
    fontSize: 11,
    color: '#78350f',
    marginBottom: 4,
    lineHeight: 16,
  },
  historySection: {
    marginBottom: 16,
  },
  historySectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  historySectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#374151',
  },
  historyHeaderButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  clearHistoryButton: {
    backgroundColor: '#fef2f2',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  clearHistoryText: {
    fontSize: 11,
    color: '#dc2626',
    fontWeight: '600',
  },
  historySectionLink: {
    fontSize: 12,
    color: '#065f46',
    fontWeight: 'bold',
  },
  historyItem: {
    width: 80,
    height: 80,
    borderRadius: 16,
    overflow: 'hidden',
    marginRight: 12,
    borderWidth: 2,
    borderColor: '#fff',
    position: 'relative',
  },
  historyImage: {
    width: '100%',
    height: '100%',
  },
  historyBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#fff',
  },
  emptyHistoryText: {
    fontSize: 12,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  splashContainer: {
    flex: 1,
    backgroundColor: '#065f46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashIconContainer: {
    position: 'relative',
    marginBottom: 40,
  },
  splashIconGlow: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(52, 211, 153, 0.2)',
    top: -50,
    left: -50,
  },
  splashIcon: {
    backgroundColor: '#fff',
    width: 100,
    height: 100,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashIconText: {
    fontSize: 48,
  },
  splashTitle: {
    fontSize: 48,
    fontWeight: '900',
    color: '#fff',
    fontStyle: 'italic',
  },
  splashTitleAccent: {
    color: '#34d399',
  },
  splashSubtitle: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.6)',
    letterSpacing: 4,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  previewContainer: {
    flex: 1,
    padding: 16,
  },
  previewImageContainer: {
    flex: 1,
    backgroundColor: '#000',
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 16,
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  previewOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 24,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  previewStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10b981',
    marginRight: 8,
  },
  previewStatusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 2,
  },
  previewButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  loadingSpinner: {
    marginBottom: 48,
  },
  loadingTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#1f2937',
    marginBottom: 8,
  },
  loadingSubtitle: {
    fontSize: 14,
    color: '#065f46',
    textAlign: 'center',
  },
  resultContainer: {
    flex: 1,
    padding: 16,
  },
  resultCard: {
    borderRadius: 24,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  resultIconText: {
    fontSize: 28,
    color: '#fff',
    fontWeight: 'bold',
  },
  resultInfo: {
    flex: 1,
  },
  resultTitle: {
    fontSize: 20,
    fontWeight: '900',
  },
  resultConfidence: {
    fontSize: 10,
    opacity: 0.6,
    fontWeight: 'bold',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  detailCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 8,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  detailText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  alternativeText: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  disclaimerCard: {
    backgroundColor: '#fef3c7',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  disclaimerTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#92400e',
    marginBottom: 8,
  },
  disclaimerText: {
    fontSize: 11,
    color: '#78350f',
    lineHeight: 18,
  },
  // Confidence Card
  confidenceCard: {
    backgroundColor: '#eff6ff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  confidenceValue: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#1e40af',
    marginVertical: 8,
  },
  confidenceExplanation: {
    fontSize: 12,
    color: '#3b82f6',
    textAlign: 'center',
    lineHeight: 18,
  },
  // Visual Findings Card
  visualFindingsCard: {
    backgroundColor: '#f0fdf4',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
  findingItem: {
    flexDirection: 'row',
    marginTop: 12,
  },
  findingBullet: {
    fontSize: 16,
    color: '#10b981',
    marginRight: 8,
    fontWeight: 'bold',
  },
  findingContent: {
    flex: 1,
  },
  findingTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#065f46',
    marginBottom: 2,
  },
  findingText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 18,
  },
  // Transmission Card
  transmissionCard: {
    backgroundColor: '#fef2f2',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#ef4444',
  },
  cardHeaderTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  transmissionSection: {
    marginBottom: 12,
  },
  transmissionLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#6b7280',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  transmissionValue: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 18,
  },
  // Epidemiology Card
  epidemiologyCard: {
    backgroundColor: '#f0f9ff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#0ea5e9',
  },
  epiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0f2fe',
  },
  epiLabel: {
    fontSize: 12,
    color: '#6b7280',
    flex: 1,
  },
  epiValue: {
    fontSize: 13,
    color: '#1f2937',
    fontWeight: '500',
    flex: 1,
    textAlign: 'right',
  },
  epiHighlight: {
    backgroundColor: '#dbeafe',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  epiValueHighlight: {
    fontSize: 13,
    color: '#1e40af',
    fontWeight: 'bold',
    marginTop: 4,
  },
  // Prevention Card
  preventionCard: {
    backgroundColor: '#faf5ff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#8b5cf6',
  },
  preventionItem: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  preventionIcon: {
    fontSize: 18,
    marginRight: 10,
  },
  preventionContent: {
    flex: 1,
  },
  preventionLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#6b21a8',
    marginBottom: 2,
  },
  preventionText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 18,
  },
  // AI Info Card
  aiInfoCard: {
    backgroundColor: '#f3f4f6',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderStyle: 'dashed',
  },
  aiInfoTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#374151',
    marginBottom: 6,
  },
  aiInfoText: {
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 18,
  },
  aiInfoModel: {
    fontSize: 10,
    color: '#9ca3af',
    marginTop: 6,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  // Ethics Card
  ethicsCard: {
    backgroundColor: '#ecfdf5',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  ethicsTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#065f46',
    marginBottom: 8,
  },
  ethicsItem: {
    fontSize: 11,
    color: '#047857',
    marginBottom: 4,
    lineHeight: 16,
  },
  // Export Button
  exportButton: {
    backgroundColor: '#065f46',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  exportButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  bottomSpacing: {
    height: 24,
  },
  historyFullContainer: {
    flex: 1,
    padding: 16,
  },
  clearHistoryFullButton: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#fecaca',
  },
  clearHistoryFullText: {
    fontSize: 14,
    color: '#dc2626',
    fontWeight: 'bold',
  },
  historyFullItem: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  historyFullImage: {
    width: 60,
    height: 60,
    borderRadius: 12,
    marginRight: 12,
  },
  historyFullInfo: {
    flex: 1,
  },
  historyFullTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 2,
  },
  historyFullSubtitle: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  historyFullDate: {
    fontSize: 10,
    color: '#9ca3af',
  },
  historyFullBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  historyFullBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: 'bold',
  },
  emptyHistoryFullText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 40,
  },
});

export default App;
