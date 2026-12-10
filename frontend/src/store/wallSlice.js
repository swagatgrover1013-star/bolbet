import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { postsApi } from "../api/postsApi";
import { withRetry, errorMessage } from "../api/client";

/* The Wall: full CRUD against our REST API (/api/posts), stored in MySQL. */
export const WALL_PAGE_SIZE = 6;

// READ (server-side pagination + search). "condition" skips a request for the page we already have.
export const fetchWall = createAsyncThunk(
  "wall/fetch",
  async ({ page = 1, query = "" }, { rejectWithValue }) => {
    try {
      const res = await withRetry(() => postsApi.list({ page, limit: WALL_PAGE_SIZE, q: query }));
      return res.data;                                   // { posts, total, page }
    } catch (err) {
      return rejectWithValue(errorMessage(err));
    }
  },
  {
    condition({ page = 1, query = "", force }, { getState }) {
      const wall = getState().wall;
      const same = wall.page === page && wall.query === query;
      if (!force && same && (wall.status === "loading" || wall.status === "succeeded")) return false;
    }
  }
);

// CREATE
export const createPost = createAsyncThunk("wall/create", async ({ title, body }, { rejectWithValue }) => {
  try {
    const res = await postsApi.create({ title, body });
    return res.data;
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

// UPDATE
export const updatePost = createAsyncThunk("wall/update", async ({ id, changes }, { rejectWithValue }) => {
  try {
    const res = await postsApi.update(id, changes);
    return res.data;
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

// DELETE
export const deletePost = createAsyncThunk("wall/delete", async (id, { rejectWithValue }) => {
  try {
    await postsApi.remove(id);
    return id;
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

// LIKE (toggle)
export const togglePostLike = createAsyncThunk("wall/like", async (id, { rejectWithValue }) => {
  try {
    const res = await postsApi.like(id);
    return res.data;                                   // { id, liked, likes }
  } catch (err) {
    return rejectWithValue(errorMessage(err));
  }
});

const initialState = {
  items: [], total: 0, page: 1, query: "",
  status: "idle", error: null, lastRequestId: null, busyIds: [], creating: false
};

const clearBusy = (state, id) => { state.busyIds = state.busyIds.filter(x => x !== id); };

const wallSlice = createSlice({
  name: "wall",
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchWall.pending, (state, action) => {
        state.status = "loading";
        state.error = null;
        state.page = action.meta.arg.page || 1;
        state.query = action.meta.arg.query || "";
        state.lastRequestId = action.meta.requestId;
      })
      .addCase(fetchWall.fulfilled, (state, action) => {
        // Ignore answers to old requests (e.g. the user typed again while this was loading).
        if (action.meta.requestId !== state.lastRequestId) return;
        state.status = "succeeded";
        state.items = action.payload.posts;
        state.total = action.payload.total;
      })
      .addCase(fetchWall.rejected, (state, action) => {
        if (action.meta.requestId !== state.lastRequestId) return;
        state.status = "failed";
        state.error = action.payload || action.error.message;
      })
      .addCase(createPost.pending,   state => { state.creating = true; })
      .addCase(createPost.fulfilled, state => { state.creating = false; })
      .addCase(createPost.rejected,  state => { state.creating = false; })
      .addCase(updatePost.pending,   (state, action) => { state.busyIds.push(action.meta.arg.id); })
      .addCase(updatePost.fulfilled, (state, action) => {
        clearBusy(state, action.meta.arg.id);
        const index = state.items.findIndex(p => p.id === action.payload.id);
        if (index >= 0) state.items[index] = action.payload;
      })
      .addCase(updatePost.rejected,  (state, action) => { clearBusy(state, action.meta.arg.id); })
      .addCase(deletePost.pending,   (state, action) => { state.busyIds.push(action.meta.arg); })
      .addCase(deletePost.fulfilled, (state, action) => {
        clearBusy(state, action.payload);
        state.items = state.items.filter(p => p.id !== action.payload);
        state.total = Math.max(0, state.total - 1);
      })
      .addCase(deletePost.rejected,  (state, action) => { clearBusy(state, action.meta.arg); })
      .addCase(togglePostLike.fulfilled, (state, action) => {
        const post = state.items.find(p => p.id === action.payload.id);
        if (post) { post.liked = action.payload.liked; post.likes = action.payload.likes; }
      });
  }
});

export default wallSlice.reducer;

export const selectWall = state => state.wall;
