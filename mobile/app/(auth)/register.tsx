import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { router } from 'expo-router';

const T = { amber: '#F59E0B', muted: '#7A7870', bg: '#F7F6F3', surface: '#FFFFFF', text: '#0F0F0E', border: '#EEEDE9' };
const CATEGORIES = ['Food & Dining', 'Fashion', 'Electronics', 'Beauty', 'Fitness', 'Travel', 'Home & Decor', 'Grocery'];

export default function RegisterScreen() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedCats, setSelectedCats] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const handleStep1 = async () => {
    if (!name.trim() || !email.trim() || !password || password.length < 8) {
      Alert.alert('Error', 'Name, email and password (8+ chars) required');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { name: name.trim(), role: 'USER' } },
      });
      if (error) { Alert.alert('Error', error.message); return; }
      setStep(2);
    } finally {
      setLoading(false);
    }
  };

  const handleFinish = async () => {
    if (selectedCats.length < 3) { Alert.alert('Error', 'Select at least 3 categories'); return; }
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const rows = selectedCats.map((cat) => ({ user_id: user.id, category: cat, score: 0.6 }));
        await supabase.from('user_category_scores').upsert(rows, { onConflict: 'user_id,category' });
      }
      router.replace('/(tabs)/feed');
    } finally {
      setLoading(false);
    }
  };

  if (step === 1) {
    return (
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
        <View style={styles.inner}>
          <Text style={styles.logo}>GeoOffer</Text>
          <Text style={styles.tagline}>Create account</Text>
          <TextInput style={styles.input} placeholder="Name" placeholderTextColor={T.muted} value={name} onChangeText={setName} />
          <TextInput style={styles.input} placeholder="Email" placeholderTextColor={T.muted} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
          <TextInput style={styles.input} placeholder="Password (8+ chars)" placeholderTextColor={T.muted} value={password} onChangeText={setPassword} secureTextEntry />
          <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleStep1} disabled={loading}>
            <Text style={styles.btnText}>{loading ? 'Creating...' : 'Continue'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 28, paddingTop: 60 }}>
      <Text style={styles.logo}>Pick categories</Text>
      <Text style={styles.tagline}>Select at least 3</Text>
      {CATEGORIES.map((cat) => {
        const isSelected = selectedCats.includes(cat);
        return (
          <TouchableOpacity
            key={cat}
            onPress={() => setSelectedCats((p) => (p.includes(cat) ? p.filter((c) => c !== cat) : [...p, cat]))}
            style={[styles.catBtn, isSelected && styles.catBtnSelected]}
          >
            <Text style={[styles.catText, isSelected && styles.catTextSelected]}>{cat}</Text>
          </TouchableOpacity>
        );
      })}
      <Text style={{ textAlign: 'center', marginVertical: 16, color: T.muted }}>{selectedCats.length} selected</Text>
      <TouchableOpacity style={[styles.btn, (selectedCats.length < 3 || loading) && styles.btnDisabled]} onPress={handleFinish} disabled={selectedCats.length < 3 || loading}>
        <Text style={styles.btnText}>Start Discovering</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  inner: { flex: 1, justifyContent: 'center', padding: 28 },
  logo: { fontSize: 32, fontWeight: '900', color: T.amber, textAlign: 'center', marginBottom: 6 },
  tagline: { fontSize: 15, color: T.muted, textAlign: 'center', marginBottom: 24 },
  input: { backgroundColor: T.surface, borderWidth: 1.5, borderColor: T.border, borderRadius: 14, padding: 15, fontSize: 15, marginBottom: 14, color: T.text },
  btn: { backgroundColor: T.amber, padding: 16, borderRadius: 16, alignItems: 'center' },
  btnDisabled: { opacity: 0.5 },
  btnText: { color: '#FFF', fontWeight: '800', fontSize: 16 },
  catBtn: { padding: 14, borderRadius: 14, marginBottom: 10, borderWidth: 2, borderColor: T.border, backgroundColor: T.surface },
  catBtnSelected: { borderColor: T.amber, backgroundColor: '#FEF3C7' },
  catText: { fontSize: 15, color: T.text },
  catTextSelected: { fontWeight: '700', color: T.amber },
});
