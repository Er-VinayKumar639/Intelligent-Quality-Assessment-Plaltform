import { configureStore } from '@reduxjs/toolkit';
import { 
  persistStore, 
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER
} from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import { combineReducers } from '@reduxjs/toolkit';

// Import slice reducers
import userReducer from './slices/userSlice';
import assessmentReducer from './slices/assessmentSlice';
import analyticsReducer from './slices/analyticsSlice';
import uiReducer from './slices/uiSlice';
import notificationReducer from './slices/notificationSlice';

// Persist config
const persistConfig = {
  key: 'root',
  version: 1,
  storage,
  whitelist: ['user', 'ui'], // Only persist user and UI state
  blacklist: ['assessments', 'analytics', 'notifications'] // Don't persist these (fetch fresh)
};

// User persist config (separate for sensitive data)
const userPersistConfig = {
  key: 'user',
  storage,
  blacklist: ['loading', 'error'] // Don't persist loading states
};

// UI persist config
const uiPersistConfig = {
  key: 'ui',
  storage,
  blacklist: ['loading', 'error'] // Don't persist loading states
};

// Combine reducers
const rootReducer = combineReducers({
  user: persistReducer(userPersistConfig, userReducer),
  assessments: assessmentReducer,
  analytics: analyticsReducer,
  ui: persistReducer(uiPersistConfig, uiReducer),
  notifications: notificationReducer
});

// Create persisted reducer
const persistedReducer = persistReducer(persistConfig, rootReducer);

// Configure store
export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
        // Ignore these field paths in all actions
        ignoredActionsPaths: ['meta.arg', 'payload.timestamp'],
        // Ignore these paths in the state
        ignoredPaths: ['items.dates']
      },
      // Add other middleware if needed
      immutableCheck: {
        // Ignore state paths for performance
        ignoredPaths: ['assessments.items', 'analytics.data']
      }
    }),
  devTools: process.env.NODE_ENV !== 'production'
});

// Create persistor
export const persistor = persistStore(store);

// Type helpers (removed TypeScript-only exports since this is a .js file)
// If using TypeScript, rename this file to index.ts and restore:
// export type RootState = ReturnType<typeof store.getState>;
// export type AppDispatch = typeof store.dispatch;

// Helper function to get current state
export const getCurrentState = () => store.getState();

// Helper function to clear persisted state
export const clearPersistedState = () => {
  persistor.purge();
  localStorage.removeItem('persist:root');
  localStorage.removeItem('persist:user');
  localStorage.removeItem('persist:ui');
};

// Store setup complete action
store.dispatch({ type: 'store/setup-complete' });

export default store;