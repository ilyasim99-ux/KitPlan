import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import LoginScreen from '../screens/LoginScreen';

export default function Index() {
  const [currentUser, setCurrentUser] = useState<any>(undefined);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    AsyncStorage.getItem('currentUser').then(data => {
      if (data) {
        setCurrentUser(JSON.parse(data));
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!loading && currentUser) {
      router.replace('/(tabs)/planning');
    }
  }, [loading, currentUser]);

  const handleLogin = async (user: any) => {
    await AsyncStorage.setItem('currentUser', JSON.stringify(user));
    setCurrentUser(user);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F5F6FA' }}>
        <ActivityIndicator size="large" color="#4A90D9" />
      </View>
    );
  }

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  // Показываем пустой экран на долю секунды перед редиректом
  return (
    <View style={{ flex: 1, backgroundColor: '#F5F6FA' }} />
  );
}