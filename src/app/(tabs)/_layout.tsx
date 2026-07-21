import { Tabs, useRouter } from 'expo-router';
import { Alert, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';

export default function TabsLayout() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const isDark = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const isAdmin = user?.role === 'admin';

  const handleLogout = () => {
    Alert.alert('Выход', 'Вы уверены, что хотите выйти?', [
      { text: 'Отмена', style: 'cancel' },
      { text: 'Выйти', onPress: async () => { await logout(); router.replace('/'); } },
    ]);
  };

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#4A90D9',
        tabBarInactiveTintColor: 'gray',
        headerShown: true,
        headerStyle: { backgroundColor: isDark ? '#1A1A2E' : '#F5F6FA' },
        headerTintColor: isDark ? '#E0E0E0' : '#2C3E50',
        tabBarStyle: {
          backgroundColor: isDark ? '#16213E' : '#FFFFFF',
          borderTopColor: isDark ? '#333' : '#EEE',
          height: 60 + (insets.bottom > 0 ? insets.bottom : 0),
          paddingBottom: insets.bottom > 0 ? insets.bottom : 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerTitle: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: user?.color || '#4A90D9', marginRight: 8 }} />
            <Text style={{ fontWeight: 'bold', fontSize: 16, color: isDark ? '#E0E0E0' : '#2C3E50' }}>{user?.name || 'Объединение'}</Text>
          </View>
        ),
        headerRight: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {isAdmin && (
              <TouchableOpacity
                onPress={() => router.push('/(tabs)/planning?openAdd=true')}
                style={{
                  width: 36, height: 36, borderRadius: 18,
                  backgroundColor: '#4A90D9', justifyContent: 'center', alignItems: 'center',
                  marginRight: 12,
                  shadowColor: '#4A90D9', shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.3, shadowRadius: 4, elevation: 4,
                }}
              >
                <Text style={{ color: 'white', fontSize: 22, fontWeight: 'bold', marginTop: -1 }}>+</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={handleLogout} style={{ marginRight: 16, padding: 8 }}>
              <Text style={{ fontSize: 20 }}>🚪</Text>
            </TouchableOpacity>
          </View>
        ),
      }}
    >
      <Tabs.Screen name="planning" options={{ title: 'Планирование', tabBarIcon: () => <Text>📅</Text> }} />
      <Tabs.Screen
        name="add"
        options={{
          title: '',
          href: isAdmin ? null : undefined,
          tabBarIcon: () => (
            <View style={{
              width: 100, height: 44, borderRadius: 22,
              backgroundColor: '#4A90D9', justifyContent: 'center', alignItems: 'center',
              shadowColor: '#4A90D9', shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3, shadowRadius: 6, elevation: 6,
            }}>
              <Text style={{ color: 'white', fontSize: 28, fontWeight: '500' }}>+</Text>
            </View>
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            router.push('/(tabs)/planning?openAdd=true');
          },
        }}
      />
      <Tabs.Screen name="results" options={{ title: 'Результаты', tabBarIcon: () => <Text>✅</Text> }} />
      <Tabs.Screen name="admin" options={{ title: 'Аналитика', tabBarIcon: () => <Text>📊</Text>, href: isAdmin ? undefined : null }} />
    </Tabs>
  );
}