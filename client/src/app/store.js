import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import { authApi } from "../features/api/authApi";
import { transactionApi } from "../features/api/transactionApi";
import authReducer, { signedIn, signedOut } from "../features/auth/authSlice.js";
import { readStoredSession } from "../features/auth/session.js";

const sessionListener = createListenerMiddleware();

sessionListener.startListening({
  actionCreator: signedIn,
  effect: ({ payload }) => {
    localStorage.setItem("token", payload.token);
    localStorage.setItem("user", JSON.stringify(payload.user ?? null));
  },
});

sessionListener.startListening({
  actionCreator: signedOut,
  effect: (_action, { dispatch }) => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    dispatch(transactionApi.util.resetApiState());
    dispatch(authApi.util.resetApiState());
  },
});

export const store = configureStore({
  preloadedState: { auth: readStoredSession(localStorage) },
  reducer: {
    auth: authReducer,
    [authApi.reducerPath]: authApi.reducer,
    [transactionApi.reducerPath]: transactionApi.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().prepend(sessionListener.middleware).concat(
      authApi.middleware,
      transactionApi.middleware,
    ),
});
