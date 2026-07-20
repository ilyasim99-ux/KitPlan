import { useState } from 'react';
import {
    Alert,
    FlatList,
    Modal,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';

// Временные данные объединений (потом заменим на запрос к API)
const UNIONS = [
  { id: '1', name: 'Театральная студия "Маска"', color: '#E74C3C' },
  { id: '2', name: 'Хор "Гармония"', color: '#3498DB' },
  { id: '3', name: 'Танцевальный коллектив "Ритм"', color: '#2ECC71' },
  { id: '4', name: 'Инструментальный ансамбль', color: '#F39C12' },
  { id: '5', name: 'Команда КВН', color: '#9B59B6' },
];

const ADMIN_SECRET = 'kit2024'; // Временный код для входа админа

export default function LoginScreen({ onLogin }) {
  const [showAdminInput, setShowAdminInput] = useState(false);
  const [adminCode, setAdminCode] = useState('');

  const handleUnionSelect = (union) => {
    onLogin({
      id: union.id,
      name: union.name,
      color: union.color,
      role: 'union',
    });
  };

  const handleAdminLogin = () => {
    if (adminCode === ADMIN_SECRET) {
      onLogin({
        id: 'admin',
        name: 'Администратор',
        color: '#000000',
        role: 'admin',
      });
    } else {
      Alert.alert('Ошибка', 'Неверный код доступа');
    }
  };

  const renderUnion = ({ item }) => (
    <TouchableOpacity
      style={[styles.unionCard, { borderLeftColor: item.color }]}
      onPress={() => handleUnionSelect(item)}
    >
      <View style={[styles.colorDot, { backgroundColor: item.color }]} />
      <Text style={styles.unionName}>{item.name}</Text>
      <Text style={styles.arrow}>→</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Культурно-творческая деятельность</Text>
      <Text style={styles.subtitle}>Выберите ваше объединение</Text>

      <FlatList
        data={UNIONS}
        renderItem={renderUnion}
        keyExtractor={(item) => item.id}
        style={styles.list}
      />

      <TouchableOpacity
        style={styles.adminButton}
        onPress={() => setShowAdminInput(!showAdminInput)}
      >
        <Text style={styles.adminButtonText}>
          {showAdminInput ? 'Скрыть' : 'Вход для администратора'}
        </Text>
      </TouchableOpacity>

      <Modal visible={showAdminInput} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Вход администратора</Text>
            <TextInput
              style={styles.input}
              placeholder="Введите код доступа"
              secureTextEntry
              value={adminCode}
              onChangeText={setAdminCode}
            />
            <TouchableOpacity style={styles.modalButton} onPress={handleAdminLogin}>
              <Text style={styles.modalButtonText}>Войти</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setShowAdminInput(false)}
            >
              <Text style={styles.cancelButtonText}>Отмена</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F6FA',
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2C3E50',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#7F8C8D',
    textAlign: 'center',
    marginBottom: 30,
  },
  list: {
    flex: 1,
  },
  unionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 12,
  },
  unionName: {
    flex: 1,
    fontSize: 16,
    color: '#2C3E50',
  },
  arrow: {
    fontSize: 18,
    color: '#BDC3C7',
  },
  adminButton: {
    padding: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  adminButtonText: {
    color: '#7F8C8D',
    fontSize: 14,
  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 24,
    width: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#DDD',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    fontSize: 16,
  },
  modalButton: {
    backgroundColor: '#4A90D9',
    padding: 14,
    borderRadius: 8,
    marginBottom: 8,
  },
  modalButtonText: {
    color: 'white',
    textAlign: 'center',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    padding: 10,
  },
  cancelButtonText: {
    color: '#7F8C8D',
    textAlign: 'center',
  },
});