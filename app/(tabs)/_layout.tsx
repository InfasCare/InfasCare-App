import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useI18n } from '@/contexts/I18nContext';
import { Colors, Brand } from '@/constants/theme';
import { usePushRegistration } from '@/hooks/usePushRegistration';

const TAB_TITLES = {
  pt: { index: 'Início', alertas: 'Alertas', localizacao: 'Localização', historico: 'Histórico', perfil: 'Perfil' },
  en: { index: 'Home', alertas: 'Alerts', localizacao: 'Location', historico: 'History', perfil: 'Profile' },
  es: { index: 'Inicio', alertas: 'Alertas', localizacao: 'Ubicación', historico: 'Historial', perfil: 'Perfil' },
} as const;

export default function TabLayout() {
  const { language } = useI18n();
  const titles = TAB_TITLES[language] ?? TAB_TITLES.pt;
  const scheme = useColorScheme() ?? 'light';
  const C = Colors[scheme];
  usePushRegistration();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor:   C.tabIconSelected,
        tabBarInactiveTintColor: C.tabIconDefault,
        tabBarStyle: {
          backgroundColor: C.tabBar,
          borderTopColor:  C.tabBarBorder,
          paddingTop: -5,
        },
        tabBarLabelStyle: {
          fontFamily: 'Poppins-Medium',
          fontSize: 10,
        },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: titles.index,
          tabBarIcon: ({ color }) => <Ionicons name="home" color={color} size={23} />,
        }}
      />
      <Tabs.Screen
        name="alertas"
        options={{
          title: titles.alertas,
          tabBarIcon: ({ color }) => <Ionicons name="notifications-outline" color={color} size={23} />,
        }}
      />
      <Tabs.Screen
        name="localizacao"
        options={{
          title: titles.localizacao,
          tabBarIcon: ({ color }) => <Ionicons name="location-outline" color={color} size={23} />,
        }}
      />
      <Tabs.Screen
        name="historico"
        options={{
          title: titles.historico,
          tabBarIcon: ({ color }) => <Ionicons name="trending-up" color={color} size={23} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: titles.perfil,
          tabBarIcon: ({ color }) => <Ionicons name="person-outline" color={color} size={23} />,
        }}
      />
    </Tabs>
  );
}