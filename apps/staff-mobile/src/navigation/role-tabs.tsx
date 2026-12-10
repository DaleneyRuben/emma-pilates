import {
  createTabStackScreenLayout,
  FloatingTabBar,
  popTabToRootOnPress,
  tabBarHidden,
} from "@pilates/mobile-core";
import { type BottomTabBarProps, createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import {
  createStaticNavigation,
  getFocusedRouteNameFromRoute,
  type ParamListBase,
  type RouteProp,
} from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import type { StaffRole } from "../notifications/notification-destinations";
import { ContactsHomeTabIcon } from "./home-tab-icon";
import { roleTabs, type StaffTab, taskRoutes } from "./staff-screen-groups";
import { StaffTabIcon } from "./staff-tab-icon";

// Every tab's root. The Assistant's Caja is Cerrar caja itself, a root that
// keeps its bar although the Administrator opens it as a task from Inicio.
const tabRoots: ReadonlySet<string> = new Set(
  Object.values(roleTabs).flatMap((tabs) => tabs.map((tab) => tab.root)),
);

// FIX-023: a screen over the tab bar drops the bottom safe area; a task,
// which hides the bar, keeps it.
const stackConfig = {
  screenLayout: createTabStackScreenLayout(taskRoutes, tabRoots),
  screenOptions: { headerShown: false },
} as const;

const tabOptions =
  ({ contactsBadge, icon, root, title }: StaffTab) =>
  ({ route }: { route: RouteProp<ParamListBase> }) => ({
    tabBarButtonTestID: `tab-${icon}`,
    tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) =>
      contactsBadge ? (
        <ContactsHomeTabIcon color={color} focused={focused} />
      ) : (
        <StaffTabIcon color={color} focused={focused} name={icon} />
      ),
    // A drawn label gives the tab no name of its own.
    tabBarAccessibilityLabel: title,
    tabBarStyle: tabBarHidden(taskRoutes, getFocusedRouteNameFromRoute(route), root)
      ? { display: "none" as const }
      : undefined,
    title,
  });

// Follow-up 225 §8: one tab bar per role, drawn like the client's, on Lino.
const tabConfig = {
  // Walkthrough n.º 28: tapping a tab opens it on its root screen.
  screenListeners: popTabToRootOnPress,
  // Redesign (rule 5): the floating capsule, 460 pt and centred on a tablet.
  tabBar: (props: BottomTabBarProps) => <FloatingTabBar {...props} />,
  screenOptions: { headerShown: false },
} as const;

const navigationFor = (tabs: readonly StaffTab[]) =>
  createStaticNavigation(
    createBottomTabNavigator({
      ...tabConfig,
      screens: Object.fromEntries(
        tabs.map((tab) => [
          tab.name,
          {
            screen: createNativeStackNavigator({ ...stackConfig, screens: tab.screens }),
            options: tabOptions(tab),
          },
        ]),
      ),
    }),
  );

export const roleNavigation: Record<StaffRole, ReturnType<typeof createStaticNavigation>> = {
  trainer: navigationFor(roleTabs.trainer),
  assistant: navigationFor(roleTabs.assistant),
  nutritionist: navigationFor(roleTabs.nutritionist),
  administrator: navigationFor(roleTabs.administrator),
  coordinator: navigationFor(roleTabs.coordinator),
};
