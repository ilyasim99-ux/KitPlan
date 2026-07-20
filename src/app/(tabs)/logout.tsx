const logout = async () => {
  await AsyncStorage.removeItem('currentUser');
  setUser(null);
};