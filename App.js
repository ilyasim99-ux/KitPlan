import AsyncStorage from '@react-native-async-storage/async-storage';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import AdminScreen from './screens/AdminScreen';
import LoginScreen from './screens/LoginScreen';
import PlanningScreen from './screens/PlanningScreen';
import ResultsScreen from './screens/ResultsScreen';

const Tab = createBottomTabNavigator();

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkSavedUser();
  }, []);

  const checkSavedUser = async () => {
    try {
      const savedUser = await AsyncStorage.getItem('currentUser');
      if (savedUser) {
        setCurrentUser(JSON.parse(savedUser));
      }
    } catch (e) {
      console.log('Ошибка загрузки пользователя:', e);
    }
    setLoading(false);
  };

  const handleLogin = async (user) => {
    await AsyncStorage.setItem('currentUser', JSON.stringify(user));
    setCurrentUser(user);
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('currentUser');
    setCurrentUser(null);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#4A90D9" />
      </View>
    );
  }

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{
          tabBarActiveTintColor: '#4A90D9',
          tabBarInactiveTintColor: 'gray',
        }}
      >
        <Tab.Screen name="Планирование">
          {(props) => <PlanningScreen {...props} user={currentUser} />}
        </Tab.Screen>
        <Tab.Screen name="Результаты">
          {(props) => <ResultsScreen {...props} user={currentUser} />}
        </Tab.Screen>
        {currentUser.role === 'admin' && (
          <Tab.Screen name="Админ">
            {(props) => <AdminScreen {...props} user={currentUser} onLogout={handleLogout} />}
          </Tab.Screen>
        )}
      </Tab.Navigator>
    </NavigationContainer>
  );
}