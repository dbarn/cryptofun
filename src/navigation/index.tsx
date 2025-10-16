import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';

import { useAuthStore } from '../store/authStore';
import { useNotifications } from '../hooks/useNotifications';
import { usePortfolioStore } from '../store/portfolioStore';
import { AuthScreen } from '../screens/AuthScreen';
import { FeedbackScreen } from '../screens/FeedbackScreen';
import { HistoricalChartScreen } from '../screens/HistoricalChartScreen';
import { PortfolioScreen } from '../screens/PortfolioScreen';
import { RecommendationDetailScreen } from '../screens/RecommendationDetailScreen';
import { RecommendationFeedScreen } from '../screens/RecommendationFeedScreen';
import { MainTabParamList, RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

function FeedbackHeaderButton() {
  const navigation = useNavigation();

  return (
    <Pressable
      onPress={() => navigation.navigate('Feedback' as never)}
      accessibilityRole="button"
      accessibilityLabel="Submit feedback"
      testID="feedback-header-button"
      style={{ paddingHorizontal: 12 }}
    >
      <Text style={{ fontWeight: '600', color: '#2563eb' }}>Feedback</Text>
    </Pressable>
  );
}

function MainTabs() {
  const offline = usePortfolioStore((state) => state.offline);
  const tabBarLabelStyle = offline ? { fontStyle: 'italic' as const } : undefined;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerRight: route.name === 'Recommendations' ? FeedbackHeaderButton : undefined,
        tabBarIcon: ({ color, size }) => {
          const iconName =
            route.name === 'Portfolio'
              ? 'briefcase'
              : route.name === 'Recommendations'
              ? 'bulb'
              : 'stats-chart';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarLabelStyle,
      })}
    >
      <Tab.Screen
        name="Portfolio"
        component={PortfolioScreen}
        options={{ title: offline ? 'Portfolio (Offline)' : 'Portfolio' }}
      />
      <Tab.Screen
        name="Recommendations"
        component={RecommendationFeedScreen}
        options={{ title: 'Recommendations' }}
      />
      <Tab.Screen
        name="Charts"
        component={HistoricalChartScreen}
        options={{ title: 'Historical Charts' }}
      />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const status = useAuthStore((state) => state.status);
  const hydrated = useAuthStore((state) => state.hydrated);
  const refreshAll = usePortfolioStore((state) => state.refreshAll);
  const hydratePortfolio = usePortfolioStore((state) => state.hydrate);
  const loadHistorical = usePortfolioStore((state) => state.loadHistorical);

  useNotifications(status === 'authenticated');

  useEffect(() => {
    hydratePortfolio().catch(() => undefined);
  }, [hydratePortfolio]);

  useEffect(() => {
    if (status === 'authenticated') {
      refreshAll().catch(() => undefined);
      loadHistorical('1M').catch(() => undefined);
    }
  }, [loadHistorical, refreshAll, status]);

  if (!hydrated) {
    return null;
  }

  return (
    <Stack.Navigator>
      {status !== 'authenticated' ? (
        <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />
      ) : (
        <>
          <Stack.Screen name="MainTabs" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen
            name="RecommendationDetail"
            component={RecommendationDetailScreen}
            options={{ title: 'Recommendation Detail' }}
          />
          <Stack.Screen name="Feedback" component={FeedbackScreen} options={{ title: 'Send Feedback' }} />
        </>
      )}
    </Stack.Navigator>
  );
}
