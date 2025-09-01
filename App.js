import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Provider as PaperProvider, Button, TextInput, Card } from 'react-native-paper';
import SmsAndroid from 'react-native-sms';
import BackgroundJob from 'react-native-background-job';

const App = () => {
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [reminderTime, setReminderTime] = useState('09:00');
  const [isReminderActive, setIsReminderActive] = useState(false);

  useEffect(() => {
    loadSettings();
    setupBackgroundJob();
  }, []);

  const loadSettings = async () => {
    try {
      const savedContactName = await AsyncStorage.getItem('contactName');
      const savedContactPhone = await AsyncStorage.getItem('contactPhone');
      const savedReminderTime = await AsyncStorage.getItem('reminderTime');
      const savedReminderActive = await AsyncStorage.getItem('isReminderActive');

      if (savedContactName) setContactName(savedContactName);
      if (savedContactPhone) setContactPhone(savedContactPhone);
      if (savedReminderTime) setReminderTime(savedReminderTime);
      if (savedReminderActive) setIsReminderActive(JSON.parse(savedReminderActive));
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const saveSettings = async () => {
    try {
      await AsyncStorage.setItem('contactName', contactName);
      await AsyncStorage.setItem('contactPhone', contactPhone);
      await AsyncStorage.setItem('reminderTime', reminderTime);
      await AsyncStorage.setItem('isReminderActive', JSON.stringify(isReminderActive));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const setupBackgroundJob = () => {
    BackgroundJob.register({
      jobKey: 'plantWateringReminder',
      job: () => {
        sendWateringReminder();
      },
    });
  };

  const startReminder = async () => {
    if (!contactName || !contactPhone) {
      Alert.alert('שגיאה', 'אנא מלא את שם איש הקשר ומספר הטלפון');
      return;
    }

    try {
      // Schedule daily reminder
      const [hours, minutes] = reminderTime.split(':');
      const scheduleTime = new Date();
      scheduleTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);

      if (scheduleTime < new Date()) {
        scheduleTime.setDate(scheduleTime.getDate() + 1);
      }

      BackgroundJob.schedule({
        jobKey: 'plantWateringReminder',
        period: 24 * 60 * 60 * 1000, // 24 hours in milliseconds
        networkType: BackgroundJob.NETWORK_TYPE_ANY,
        requiresCharging: false,
        requiresDeviceIdle: false,
        exact: true,
        startAt: scheduleTime.getTime(),
      });

      setIsReminderActive(true);
      saveSettings();
      Alert.alert('הצלחה', 'התזכורת הופעלה בהצלחה!');
    } catch (error) {
      console.error('Error starting reminder:', error);
      Alert.alert('שגיאה', 'לא ניתן להפעיל את התזכורת');
    }
  };

  const stopReminder = async () => {
    try {
      BackgroundJob.cancel({ jobKey: 'plantWateringReminder' });
      setIsReminderActive(false);
      saveSettings();
      Alert.alert('הצלחה', 'התזכורת בוטלה');
    } catch (error) {
      console.error('Error stopping reminder:', error);
    }
  };

  const sendWateringReminder = () => {
    const message = `שלום ${contactName}! זה הזמן להשקות את העציצים 🌱💧`;
    
    if (Platform.OS === 'android') {
      SmsAndroid.sms(contactPhone, message, (fail) => {
        if (fail) {
          console.error('SMS failed to send');
        }
      });
    }
  };

  const testSMS = () => {
    if (!contactPhone) {
      Alert.alert('שגיאה', 'אנא הזן מספר טלפון תחילה');
      return;
    }
    sendWateringReminder();
    Alert.alert('הצלחה', 'הודעת SMS נשלחה בהצלחה!');
  };

  return (
    <PaperProvider>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>🌱 תזכורת השקיית עציצים</Text>
          <Text style={styles.subtitle}>קבל תזכורת יומית להשקיית העציצים</Text>
        </View>

        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.cardTitle}>פרטי איש קשר</Text>
            
            <TextInput
              label="שם איש הקשר"
              value={contactName}
              onChangeText={setContactName}
              style={styles.input}
              mode="outlined"
            />

            <TextInput
              label="מספר טלפון"
              value={contactPhone}
              onChangeText={setContactPhone}
              style={styles.input}
              mode="outlined"
              keyboardType="phone-pad"
            />

            <TextInput
              label="שעת התזכורת"
              value={reminderTime}
              onChangeText={setReminderTime}
              style={styles.input}
              mode="outlined"
              placeholder="09:00"
            />

            <View style={styles.buttonContainer}>
              <Button
                mode="contained"
                onPress={startReminder}
                style={[styles.button, styles.startButton]}
                disabled={isReminderActive}
              >
                הפעל תזכורת
              </Button>

              <Button
                mode="outlined"
                onPress={stopReminder}
                style={[styles.button, styles.stopButton]}
                disabled={!isReminderActive}
              >
                בטל תזכורת
              </Button>
            </View>

            <Button
              mode="outlined"
              onPress={testSMS}
              style={styles.testButton}
            >
              בדוק שליחת SMS
            </Button>

            {isReminderActive && (
              <View style={styles.statusContainer}>
                <Text style={styles.statusText}>✅ התזכורת פעילה</Text>
                <Text style={styles.statusSubtext}>
                  תזכורת יומית תישלח ל-{contactName} בשעה {reminderTime}
                </Text>
              </View>
            )}
          </Card.Content>
        </Card>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            האפליקציה תשלח תזכורת יומית ב-SMS לאיש הקשר שבחרת
          </Text>
        </View>
      </SafeAreaView>
    </PaperProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#4CAF50',
    padding: 20,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
    marginTop: 5,
  },
  card: {
    margin: 20,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  input: {
    marginBottom: 15,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  button: {
    flex: 1,
    marginHorizontal: 5,
  },
  startButton: {
    backgroundColor: '#4CAF50',
  },
  stopButton: {
    borderColor: '#f44336',
    borderWidth: 2,
  },
  testButton: {
    marginBottom: 15,
  },
  statusContainer: {
    backgroundColor: '#E8F5E8',
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#2E7D32',
    textAlign: 'center',
  },
  statusSubtext: {
    fontSize: 14,
    color: '#2E7D32',
    textAlign: 'center',
    marginTop: 5,
  },
  footer: {
    padding: 20,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});

export default App;

