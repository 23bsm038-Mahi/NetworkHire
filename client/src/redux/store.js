import { configureStore, createSlice } from "@reduxjs/toolkit";

const auth = createSlice({
  name: "auth",
  initialState: { user: null, status: "loading" },
  reducers: {
    sessionSet: (_state, action) => ({ user: action.payload.user, status: "ready" }),
    sessionCleared: () => ({ user: null, status: "ready" })
  }
});

const ui = createSlice({
  name: "ui",
  initialState: { dark: localStorage.getItem("networkhire-theme") === "dark" },
  reducers: {
    themeToggled: (state) => {
      state.dark = !state.dark;
      localStorage.setItem("networkhire-theme", state.dark ? "dark" : "light");
    }
  }
});

export const { sessionSet, sessionCleared } = auth.actions;
export const { themeToggled } = ui.actions;
export const store = configureStore({ reducer: { auth: auth.reducer, ui: ui.reducer } });
