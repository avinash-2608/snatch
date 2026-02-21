import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { router } from 'expo-router';

const T = { amber: '#F59E0B', bg: '#F7F6F3', surface: '#FFFFFF', text: '#0F0F0E', muted: '#7A7870', border: '#EEEDE9' };

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const login = async () => {
    if (!email?.trim() || !password) { Alert.alert('Error', 'Please fill in all fields'); return; }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) Alert.alert('Login Failed', error.message);
      else router.replace('/(tabs)/feed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={styles.inner}>
        <Text style={styles.logo}>GeoOffer</Text>
        <Text style={styles.tagline}>Discover deals near you</Text>
        <TextInput style={styles.input} placeholder="Email" placeholderTextColor={T.muted} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <TextInput style={styles.input} placeholder="Password" placeholderTextColor={T.muted} value={password} onChangeText={setPassword} secureTextEntry />
        <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={login} disabled={loading}>
          <Text style={styles.btnText}>{loading ? 'Signing in...' : 'Sign In'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => router.push('/(auth)/register')} style={{ marginTop: 16 }}>
          <Text style={styles.link}>Don't have an account? Register</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  inner: { flex: 1, justifyContent: 'center', padding: 28 },
  logo: { fontSize: 40, fontWeight: '900', color: T.amber, textAlign: 'center', marginBottom: 6 },
  tagline: { fontSize: 15, color: T.muted, textAlign: 'center', marginBottom: 40 },
  input: { backgroundColor: T.surface, borderWidth: 1.5, borderColor: T.border, borderRadius: 14, padding: 15, fontSize: 15, marginBottom: 14, color: T.text },
  btn: { backgroundColor: T.amber, padding: 16, borderRadius: 16, alignItems: 'center' },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#FFF', fontWeight: '800', fontSize: 16 },
  link: { textAlign: 'center', color: T.muted, fontSize: 14 },
});
