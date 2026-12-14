import { createSlice } from "@reduxjs/toolkit";

const authSlice = createSlice({
  name: "auth",
  initialState: { token: null, user: null },
  reducers: {
    signedIn: (_state, { payload }) => ({
      token: payload.token,
      user: payload.user ?? null,
    }),
    signedOut: () => ({ token: null, user: null }),
  },
});

export const { signedIn, signedOut } = authSlice.actions;
export default authSlice.reducer;
