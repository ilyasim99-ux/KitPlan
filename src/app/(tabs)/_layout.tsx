import { Tabs } from 'expo-router';
import { Alert, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';

export default function TabsLayout() {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert('Выход', 'Вы уверены, что хотите выйти?', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Выйти', onPress: logout },
    ]);
  };

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#4A90D9',
        tabBarInactiveTintColor: 'gray',
        headerShown: true,
        headerStyle: { backgroundColor: '#F5F6FA' },
        headerTitle: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ 
              width: 10, 
              height: 10, 
              borderRadius: 5, 
              backgroundColor: user?.color || '#4A90D9',
              marginRight: 8 
            }} />
            <Text style={{ fontWeight: 'bold', fontSize: 16, color: '#2C3E50' }}>
              {user?.name || 'Загрузка...'}
            </Text>
          </View>
        ),
        headerRight: () => (
          <TouchableOpacity onPress={handleLogout} style={{ marginRight: 16, padding: 8 }}>
            <Text style={{ fontSize: 20 }}>🚪</Text>
          </TouchableOpacity>
        ),
      }}
    >
      <Tabs.Screen
        name="planning"
        options={{
          title: 'Планирование',
          tabBarIcon: () => <Text>📅</Text>,
        }}
      />
      <Tabs.Screen
        name="results"
        options={{
          title: 'Результаты',
          tabBarIcon: () => <Text>✅</Text>,
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Аналитика',
          tabBarIcon: () => <Text>📊</Text>,
          href: user?.role === 'admin' ? undefined : null,
        }}
      />
    </Tabs>
  );
}