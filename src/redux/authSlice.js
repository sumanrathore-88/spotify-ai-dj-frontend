
import { createSlice } from "@reduxjs/toolkit";

// Get saved authentication data
const getInitialState = () => {
  try {
    const token = sessionStorage.getItem("token");
    const savedUser = sessionStorage.getItem("user");

    return {
      user: savedUser ? JSON.parse(savedUser) : null,
      token: token || null,
      isAuthenticated: Boolean(token && savedUser),
    };
  } catch {
    return {
      user: null,
      token: null,
      isAuthenticated: false,
    };
  }
};

// Initial authentication state
const initialState = getInitialState();

// Create authentication slice
const authSlice = createSlice({
  name: "auth",

  initialState,

  reducers: {
    // Login successful
    setCredentials: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
    },

    // Logout user
    clearCredentials: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
    },
  },
});

// Export actions
export const {
  setCredentials,
  clearCredentials,
} = authSlice.actions;

// Export reducer
export default authSlice.reducer;
