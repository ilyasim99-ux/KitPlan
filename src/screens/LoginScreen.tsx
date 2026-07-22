import { useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';

interface Union {
  id: string;
  name: string;
  color: string;
  email: string;
}

interface Props {
  onLogin: (email: string, password: string) => Promise<void>;
}

const UNIONS: Union[] = [
  { id: '1', name: 'Театральная студия "Маска"', color: '#E74C3C', email: 'teatr@kitplan.ru' },
  { id: '2', name: 'Хор "Гармония"', color: '#3498DB', email: 'choir@kitplan.ru' },
  { id: '3', name: 'Танцевальный коллектив "Ритм"', color: '#2ECC71', email: 'dance@kitplan.ru' },
  { id: '4', name: 'Инструментальный ансамбль', color: '#F39C12', email: 'music@kitplan.ru' },
  { id: '5', name: 'Команда КВН', color: '#9B59B6', email: 'kvn@kitplan.ru' },
];

export default function LoginScreen({ onLogin }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const bgColor = isDark ? '#1A1A2E' : '#F5F6FA';
  const cardBg = isDark ? '#16213E' : '#FFFFFF';
  const textColor = isDark ? '#E0E0E0' : '#2C3E50';
  const subTextColor = isDark ? '#A0A0A0' : '#7F8C8D';
  const modalBg = isDark ? '#16213E' : '#FFFFFF';

  const [showAdminInput, setShowAdminInput] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [selectedUnion, setSelectedUnion] = useState<Union | null>(null);
  const [unionPassword, setUnionPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  const handleUnionPress = (union: Union) => {
    setSelectedUnion(union);
    setUnionPassword('');
    setShowPassword(false);
  };

  const handleUnionLogin = async () => {
    if (!selectedUnion) return;
    setLoading(true);
    try {
      await onLogin(selectedUnion.email, unionPassword);
    } catch (e: any) {
      Alert.alert('Ошибка', e.message || 'Неверный пароль');
    }
    setLoading(false);
    setSelectedUnion(null);
  };

  const handleAdminLogin = async () => {
    setLoading(true);
    try {
      await onLogin('admin@kitplan.ru', adminCode);
    } catch (e: any) {
      Alert.alert('Ошибка', e.message || 'Неверный код');
    }
    setLoading(false);
  };

  const renderUnion = ({ item }: { item: Union }) => (
    <TouchableOpacity style={[styles.unionCard, { borderLeftColor: item.color, backgroundColor: cardBg }]} onPress={() => handleUnionPress(item)}>
      <View style={[styles.colorDot, { backgroundColor: item.color }]} />
      <Text style={[styles.unionName, { color: textColor }]}>{item.name}</Text>
      <Text style={styles.arrow}>→</Text>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <Text style={[styles.title, { color: textColor }]}>Культурно-творческая деятельность</Text>
      <Text style={[styles.subtitle, { color: subTextColor }]}>Выберите ваше объединение</Text>
      <FlatList data={UNIONS} renderItem={renderUnion} keyExtractor={item => item.id} style={styles.list} />

      <TouchableOpacity style={styles.adminButton} onPress={() => setShowAdminInput(!showAdminInput)}>
        <Text style={[styles.adminButtonText, { color: subTextColor }]}>{showAdminInput ? 'Скрыть' : 'Вход для администратора'}</Text>
      </TouchableOpacity>

      <Modal visible={!!selectedUnion} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { backgroundColor: modalBg }]}>
            <View style={[styles.modalDot, { backgroundColor: selectedUnion?.color }]} />
            <Text style={[styles.modalTitle, { color: textColor }]}>{selectedUnion?.name}</Text>
            <Text style={[styles.modalSubtitle, { color: subTextColor }]}>Введите пароль объединения</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={[styles.passwordInput, { color: textColor }]}
                placeholder="Пароль"
                placeholderTextColor={subTextColor}
                secureTextEntry={!showPassword}
                value={unionPassword}
                onChangeText={setUnionPassword}
                autoFocus
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
                <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.modalButton, loading && { opacity: 0.5 }]} onPress={handleUnionLogin} disabled={loading}>
              <Text style={styles.modalButtonText}>{loading ? 'Вход...' : 'Войти'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setSelectedUnion(null)}>
              <Text style={[styles.cancelButtonText, { color: subTextColor }]}>Назад</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showAdminInput} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={[styles.modalContent, { backgroundColor: modalBg }]}>
            <Text style={[styles.modalTitle, { color: textColor }]}>Вход администратора</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={[styles.passwordInput, { color: textColor }]}
                placeholder="Введите пароль"
                placeholderTextColor={subTextColor}
                secureTextEntry={!showAdminPassword}
                value={adminCode}
                onChangeText={setAdminCode}
              />
              <TouchableOpacity onPress={() => setShowAdminPassword(!showAdminPassword)} style={styles.eyeButton}>
                <Text style={styles.eyeIcon}>{showAdminPassword ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={[styles.modalButton, { backgroundColor: '#000' }, loading && { opacity: 0.5 }]} onPress={handleAdminLogin} disabled={loading}>
              <Text style={styles.modalButtonText}>{loading ? 'Вход...' : 'Войти'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelButton} onPress={() => setShowAdminInput(false)}>
              <Text style={[styles.cancelButtonText, { color: subTextColor }]}>Отмена</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: 20 },
  title: { fontSize: 28, fontWeight: 'bold', textAlign: 'center', marginBottom: 8 },
  subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 30 },
  list: { flex: 1 },
  unionCard: { borderRadius: 12, padding: 16, marginBottom: 12, flexDirection: 'row', alignItems: 'center', borderLeftWidth: 4, elevation: 2 },
  colorDot: { width: 12, height: 12, borderRadius: 6, marginRight: 12 },
  unionName: { flex: 1, fontSize: 16 },
  arrow: { fontSize: 18, color: '#BDC3C7' },
  adminButton: { padding: 12, alignItems: 'center', marginBottom: 20 },
  adminButtonText: { fontSize: 14 },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { borderRadius: 16, padding: 24, width: '80%', alignItems: 'center' },
  modalDot: { width: 20, height: 20, borderRadius: 10, marginBottom: 12 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 4, textAlign: 'center' },
  modalSubtitle: { fontSize: 14, marginBottom: 16, textAlign: 'center' },
  passwordContainer: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#DDD', borderRadius: 8, marginBottom: 16, width: '100%' },
  passwordInput: { flex: 1, padding: 12, fontSize: 16 },
  eyeButton: { padding: 12 },
  eyeIcon: { fontSize: 20 },
  modalButton: { backgroundColor: '#4A90D9', padding: 14, borderRadius: 8, marginBottom: 8, width: '100%' },
  modalButtonText: { color: 'white', textAlign: 'center', fontSize: 16, fontWeight: 'bold' },
  cancelButton: { padding: 10 },
  cancelButtonText: { textAlign: 'center' },
});