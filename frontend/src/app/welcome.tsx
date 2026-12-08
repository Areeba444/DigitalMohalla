import { router } from 'expo-router';
import { ArrowRight, HandHeart, MapPin, Moon, ShieldCheck, Sun, Undo2 } from 'lucide-react-native';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { useLayout } from '@/ui/responsive';
import { Logo } from '@/ui/Logo';
import { font } from '@/theme/tokens';

const photos = {
  home: 'https://images.unsplash.com/photo-1667650708785-2179a8eb2b70?auto=format&fit=crop&w=1100&q=85',
  street: 'https://images.unsplash.com/photo-1759250453086-08388e16ea8b?auto=format&fit=crop&w=700&q=85',
  houses: 'https://images.unsplash.com/photo-1631446486689-b687b4373e72?auto=format&fit=crop&w=900&q=85',
};
const palettes = {
  rose: { name: 'Rose courtyard', light: ['#E8C5B9','#FFF4EE','#F6E5DD','#2D2925','#665A52','#9A5C4D','#D9B9AC'], dark: ['#251F1D','#322A27','#403430','#F8EEE7','#D6BDB2','#E6AD9A','#685249'] },
  moss: { name: 'Moss & cream', light: ['#D8DDC5','#F7F4E8','#ECEBD9','#26352C','#536254','#55704D','#C3CCAE'], dark: ['#1B2922','#25362C','#304537','#F1F1DF','#C0CEB9','#A9C397','#536956'] },
} as const;
export default function Welcome() {
  const { scheme, setChoice, palette, setPalette } = useTheme();
  const [outer, paper, inset, ink, muted, accent, border] = palettes[palette][scheme === 'dark' ? 'dark' : 'light'];
  const { width, gutter } = useLayout();
  const wide = width >= 850, compact = width < 480;
  const insets = useSafeAreaInsets();
  const heading = { color: ink, fontFamily: font.semibold, letterSpacing: -1.2 };
  const body = { color: muted, fontFamily: font.regular, fontSize: 16, lineHeight: 26 };
  const button = (label: string, to: '/register' | '/login', outline = false) => <Pressable accessibilityRole="button" onPress={() => router.push(to)} style={{ minHeight: 48, borderRadius: 28, paddingHorizontal: 21, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9, borderWidth: 1, borderColor: accent, backgroundColor: outline ? 'transparent' : accent }}><Text style={{ color: outline ? accent : paper, fontFamily: font.bold }}>{label}</Text>{!outline && <ArrowRight size={16} color={paper} />}</Pressable>;
  const photo = (uri: string, label: string) => <Image source={{ uri }} accessibilityLabel={label} resizeMode="cover" style={{ width: '100%', height: '100%' }} />;
  return <ScrollView style={{ flex: 1, backgroundColor: outer }} contentContainerStyle={{ paddingTop: insets.top + (wide ? 28 : 0), paddingBottom: insets.bottom + 30 }}>
    <View style={{ width: '100%', maxWidth: 1320, alignSelf: 'center', paddingHorizontal: gutter, paddingBottom: 65, backgroundColor: paper, borderRadius: wide ? 56 : 0, overflow: 'hidden' }}>
      <View style={{ minHeight: 85, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9, flexShrink: 1 }}><Logo size={compact ? 27 : 34} color={accent} /><Text style={{ color: ink, fontFamily: font.bold, fontSize: compact ? 17 : 23 }}>Digital Mohalla</Text></View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? 3 : 14 }}><Pressable accessibilityRole="button" accessibilityLabel={scheme === 'dark' ? 'Use light mode' : 'Use dark mode'} onPress={() => setChoice(scheme === 'dark' ? 'light' : 'dark')} style={{ padding: 10 }}>{scheme === 'dark' ? <Sun size={19} color={ink} /> : <Moon size={19} color={ink} />}</Pressable><Pressable accessibilityRole="button" onPress={() => router.push('/login')} style={{ padding: 9 }}><Text style={{ color: ink, fontWeight: '600' }}>Log in</Text></Pressable>{!compact && button('Join your mohalla', '/register')}</View>
      </View>
      <View style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'center', gap: wide ? 60 : 28, paddingTop: wide ? 64 : 12, paddingBottom: wide ? 90 : 45 }}>
        {wide && <View style={{ width: '47%', height: 540, flexDirection: 'row', alignItems: 'center', gap: 13 }}><View style={{ flex: 1, height: '100%', borderRadius: 180, overflow: 'hidden', borderWidth: 5, borderColor: inset }}>{photo(photos.home, 'Residential lane in Rawalpindi')}</View><View style={{ flex: 0.72, height: '73%', borderRadius: 180, overflow: 'hidden', borderWidth: 5, borderColor: inset }}>{photo(photos.street, 'A leafy home courtyard')}</View></View>}
        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', alignItems: 'flex-start', gap: 22 }}><Text style={{ color: accent, fontSize: 12, letterSpacing: 2, fontWeight: '700' }}>A LITTLE CLOSER TO HOME</Text><Text accessibilityRole="header" style={[heading, { fontSize: wide ? 62 : compact ? 42 : 54, lineHeight: wide ? 69 : compact ? 48 : 60 }]}>Good neighbours make a street feel like home.</Text><Text style={[body, { maxWidth: 480 }]}>Borrow a drill for the small fix. Share a deg for the big gathering. Digital Mohalla helps neighbours exchange what they have, with a clearer way to build trust.</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{button('Join your mohalla', '/register')}{button('Explore the demo', '/login', true)}</View><View style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}><ShieldCheck size={16} color={accent} /><Text style={{ color: muted, fontSize: 13 }}>Your exact address stays private.</Text></View></View>
        {!wide && <View style={{ width: '100%', height: compact ? 245 : 340, flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1, height: '100%', borderRadius: 150, overflow: 'hidden', borderWidth: 4, borderColor: inset }}>{photo(photos.home, 'Residential lane in Rawalpindi')}</View><View style={{ flex: 0.7, height: '76%', borderRadius: 150, overflow: 'hidden', borderWidth: 4, borderColor: inset }}>{photo(photos.street, 'A leafy home courtyard')}</View></View>}
      </View>
      <View style={{ borderTopWidth: 1, borderColor: border, paddingTop: 28, paddingBottom: 70 }}><Text style={{ color: muted, fontSize: 12, letterSpacing: 1.5, marginBottom: 14 }}>EXPLORE THE FEEL</Text><View accessibilityRole="tablist" accessibilityLabel="Landing page palette" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>{(Object.keys(palettes) as (keyof typeof palettes)[]).map(key => <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: palette === key }} onPress={() => setPalette(key)} style={{ minHeight: 45, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 15, borderRadius: 24, backgroundColor: palette === key ? inset : 'transparent', borderWidth: 1, borderColor: palette === key ? accent : border }}><View style={{ width: 15, height: 15, borderRadius: 8, backgroundColor: palettes[key][scheme === 'dark' ? 'dark' : 'light'][5] }} /><Text style={{ color: ink, fontWeight: palette === key ? '700' : '400' }}>{palettes[key].name}</Text></Pressable>)}</View></View>
      <View style={{ flexDirection: wide ? 'row' : 'column', gap: wide ? 40 : 28, alignItems: 'center', paddingVertical: 25 }}><View style={{ width: wide ? '50%' : '100%', flexShrink: 0, gap: 17 }}><Text style={[heading, { fontSize: wide ? 47 : 38, lineHeight: wide ? 54 : 44 }]}>From a simple ask to a thoughtful return.</Text><Text style={body}>Sharing works best when everyone knows what happens next.</Text>{[[MapPin, 'Find it nearby', 'See what people in your verified mohalla are happy to lend.'], [HandHeart, 'Agree and hand over', "Set dates together and record the item's condition."], [Undo2, 'Return with confidence', 'Confirm the return and review the exchange.']].map(([StepIcon, title, detail], i) => <View key={title as string} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 15, paddingVertical: 9 }}><View style={{ width: 43, height: 43, borderRadius: 22, borderWidth: 1, borderColor: border, alignItems: 'center', justifyContent: 'center', backgroundColor: inset }}><StepIcon size={20} color={accent} /></View><View style={{ flex: 1 }}><Text style={{ color: ink, fontSize: 17, fontWeight: '600' }}>{i + 1}. {title as string}</Text><Text style={[body, { fontSize: 14, lineHeight: 22, marginTop: 4 }]}>{detail as string}</Text></View></View>)}</View><View style={{ width: wide ? '40%' : '100%', flexShrink: 0, height: wide ? 420 : 280, borderRadius: 220, overflow: 'hidden', borderWidth: 8, borderColor: inset }}>{photo(photos.houses, 'Residential street with homes and trees')}</View></View>
      <View style={{ marginTop: 55, backgroundColor: inset, borderRadius: 28, padding: wide ? 48 : 26, alignItems: 'center', gap: 18 }}><Text style={[heading, { textAlign: 'center', fontSize: wide ? 42 : 32 }]}>A borrowed ladder. A familiar face. A stronger mohalla.</Text><Text style={[body, { textAlign: 'center', maxWidth: 620 }]}>Verified history and clear handovers help people decide how to share. The choice stays with the neighbours involved.</Text>{button('Get started', '/register')}</View>
      <Text style={{ color: muted, marginTop: 38, textAlign: 'center', fontSize: 12 }}>Digital Mohalla · FAST-NUCES FYP · Example experience</Text>
    </View>
  </ScrollView>;
}
