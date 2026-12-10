import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { metaApi } from "../api/metaApi";
import { errorMessage } from "../api/client";

/* The activity feed is written by MySQL triggers (new user, new bet, vote, result). */
export const fetchFeed = createAsyncThunk("feed/fetch", async (_arg, { rejectWithValue }) => {
  try {
    const res = await metaApi.feed(12);
    return res.data;
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

const feedSlice = createSlice({
  name: "feed",
  initialState: { items: [], status: "idle" },
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchFeed.pending, state => { if (state.status === "idle") state.status = "loading"; })
      .addCase(fetchFeed.fulfilled, (state, action) => { state.status = "succeeded"; state.items = action.payload; })
      .addCase(fetchFeed.rejected, state => { state.status = state.items.length ? "succeeded" : "failed"; });
  }
});

export default feedSlice.reducer;

export const selectFeed = state => state.feed.items;
