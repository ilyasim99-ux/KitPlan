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

interface Union {
  id: string;
  name: string;
  color: string;
  password: string;
}

interface Props {
  onLogin: (user: any) => void;
}

const UNIONS: Union[] = [
  { id: '1', name: 'Театральная студия "Маска"', color: '#E74C3C', password: '1234' },
  { id: '2', name: 'Хор "Гармония"', color: '#3498DB', password: '2345' },
  { id: '3', name: 'Танцевальный коллектив "Ритм"', color: '#2ECC71', password: '3456' },
  { id: '4', name: 'Инструментальный ансамбль', color: '#F39C12', password: '4567' },
  { id: '5', name: 'Команда КВН', color: '#9B59B6', password: '5678' },
];

const ADMIN_SECRET = 'kit2024';

export default function LoginScreen({ onLogin }: Props) {
  const [showAdminInput, setShowAdminInput] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [selectedUnion, setSelectedUnion] = useState<Union | null>(null);
  const [unionPassword, setUnionPassword] = useState('');

  const handleUnionPress = (union: Union) => {
    setSelectedUnion(union);
    setUnionPassword('');
  };

  const handleUnionLogin = () => {
    if (!selectedUnion) return;
    
    if (unionPassword === selectedUnion.password) {
      onLogin({
        id: selectedUnion.id,
        name: selectedUnion.name,
        color: selectedUnion.color,
        role: 'union',
      });
      setSelectedUnion(null);
    } else {
      Alert.alert('Ошибка', 'Неверный пароль объединения');
    }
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

  const renderUnion = ({ item }: { item: Union }) => (
    <TouchableOpacity
      style={[styles.unionCard, { borderLeftColor: item.color }]}
      onPress={() => handleUnionPress(item)}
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

      {/* Модальное окно для пароля объединения */}
      <Modal visible={!!selectedUnion} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={[styles.modalDot, { backgroundColor: selectedUnion?.color }]} />
            <Text style={styles.modalTitle}>{selectedUnion?.name}</Text>
            <Text style={styles.modalSubtitle}>Введите пароль объединения</Text>
            <TextInput
              style={styles.input}
              placeholder="Пароль"
              secureTextEntry
              value={unionPassword}
              onChangeText={setUnionPassword}
              autoFocus
            />
            <TouchableOpacity style={styles.modalButton} onPress={handleUnionLogin}>
              <Text style={styles.modalButtonText}>Войти</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => setSelectedUnion(null)}
            >
              <Text style={styles.cancelButtonText}>Назад</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Модальное окно для админа */}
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
            <TouchableOpacity style={[styles.modalButton, { backgroundColor: '#000' }]} onPress={handleAdminLogin}>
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
    alignItems: 'center',
  },
  modalDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#7F8C8D',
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
    width: '100%',
  },
  modalButton: {
    backgroundColor: '#4A90D9',
    padding: 14,
    borderRadius: 8,
    marginBottom: 8,
    width: '100%',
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