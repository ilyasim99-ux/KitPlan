import { useColorScheme } from 'react-native';

export function useTheme() {
  const isDark = useColorScheme() === 'dark';
  return {
    isDark,
    bgColor: isDark ? '#1A1A2E' : '#F5F6FA',
    cardBg: isDark ? '#16213E' : '#FFFFFF',
    textColor: isDark ? '#E0E0E0' : '#2C3E50',
    subTextColor: isDark ? '#A0A0A0' : '#7F8C8D',
    borderColor: isDark ? '#333' : '#EEE',
    inputBg: isDark ? '#0F3460' : '#FFFFFF',
    inputBorder: isDark ? '#444' : '#DDD',
    modalBg: isDark ? '#16213E' : '#FFFFFF',
    calTheme: isDark ? {
      backgroundColor: '#1A1A2E',
      calendarBackground: '#16213E',
      textSectionTitleColor: '#A0A0A0',
      dayTextColor: '#E0E0E0',
      todayTextColor: '#4A90D9',
      selectedDayTextColor: '#FFF',
      monthTextColor: '#E0E0E0',
      arrowColor: '#4A90D9',
      textDisabledColor: '#555',
    } : {
      todayTextColor: '#4A90D9',
      selectedDayBackgroundColor: '#4A90D9',
      arrowColor: '#4A90D9',
      selectedDayTextColor: '#FFF',
    },
  };
}