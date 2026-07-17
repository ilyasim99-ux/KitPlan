import { StyleSheet, Text, View } from 'react-native';

interface Props {
  user: any;
}

export default function ResultsScreen({ user }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>✅ Фактические результаты</Text>
      <Text style={styles.subtext}>{user?.name}</Text>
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
});