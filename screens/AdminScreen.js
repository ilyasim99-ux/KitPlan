import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function AdminScreen({ user, onLogout }) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>🔧 Админ-панель</Text>
      <Text style={styles.subtext}>Аналитика и экспорт</Text>
      <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
        <Text style={styles.logoutText}>Выйти</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F5F6FA',
  },
  text: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtext: {
    fontSize: 16,
    color: '#7F8C8D',
    marginTop: 8,
  },
  logoutButton: {
    marginTop: 40,
    padding: 12,
    backgroundColor: '#E74C3C',
    borderRadius: 8,
  },
  logoutText: {
    color: 'white',
    fontSize: 16,
  },
});