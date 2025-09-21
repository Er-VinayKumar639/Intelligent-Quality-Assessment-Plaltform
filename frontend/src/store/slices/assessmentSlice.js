import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { assessmentApi } from '../../services/api';

// Async thunks for API calls
export const fetchAssessments = createAsyncThunk(
  'assessments/fetchAssessments',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await assessmentApi.getAssessments(params);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchAssessment = createAsyncThunk(
  'assessments/fetchAssessment',
  async (id, { rejectWithValue }) => {
    try {
      const response = await assessmentApi.getAssessment(id);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const createAssessment = createAsyncThunk(
  'assessments/createAssessment',
  async (assessmentData, { rejectWithValue }) => {
    try {
      const response = await assessmentApi.createAssessment(assessmentData);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateAssessment = createAsyncThunk(
  'assessments/updateAssessment',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await assessmentApi.updateAssessment(id, data);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const deleteAssessment = createAsyncThunk(
  'assessments/deleteAssessment',
  async (id, { rejectWithValue }) => {
    try {
      await assessmentApi.deleteAssessment(id);
      return id;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const analyzeAssessment = createAsyncThunk(
  'assessments/analyzeAssessment',
  async ({ id, metrics }, { rejectWithValue }) => {
    try {
      const response = await assessmentApi.analyzeAssessment(id, { metrics });
      return { id, analysis: response };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const addComment = createAsyncThunk(
  'assessments/addComment',
  async ({ assessmentId, comment }, { rejectWithValue }) => {
    try {
      const response = await assessmentApi.addComment(assessmentId, comment);
      return { assessmentId, comment: response };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const bulkUpdateStatus = createAsyncThunk(
  'assessments/bulkUpdateStatus',
  async ({ assessmentIds, status }, { rejectWithValue }) => {
    try {
      const response = await assessmentApi.bulkUpdateStatus({ assessmentIds, status });
      return { assessmentIds, status, updatedAssessments: response };
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const exportAssessments = createAsyncThunk(
  'assessments/exportAssessments',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await assessmentApi.exportAssessments(params);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const getAssessmentStats = createAsyncThunk(
  'assessments/getStats',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await assessmentApi.getStats(params);
      return response;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Initial state
const initialState = {
  // Assessment list
  assessments: [],
  totalAssessments: 0,
  totalPages: 0,
  currentPage: 1,
  
  // Selected assessment
  selectedAssessment: null,
  
  // Statistics
  stats: {
    total: 0,
    completed: 0,
    pending: 0,
    overdue: 0,
    averageScore: 0,
    completionRate: 0
  },
  
  // UI state
  loading: false,
  creating: false,
  updating: false,
  deleting: false,
  analyzing: false,
  exporting: false,
  
  // Error state
  error: null,
  validationErrors: {},
  
  // Filters
  filters: {
    status: '',
    type: '',
    department: '',
    priority: '',
    assessor: '',
    dateFrom: '',
    dateTo: '',
    search: ''
  },
  
  // Sorting
  sortBy: 'createdAt',
  sortOrder: 'desc',
  
  // Last updated
  lastUpdated: null
};

// Assessment slice
const assessmentSlice = createSlice({
  name: 'assessments',
  initialState,
  reducers: {
    // Clear assessments
    clearAssessments: (state) => {
      state.assessments = [];
      state.totalAssessments = 0;
      state.totalPages = 0;
      state.currentPage = 1;
      state.selectedAssessment = null;
    },
    
    // Set filters
    setFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload };
      state.currentPage = 1; // Reset to first page when filtering
    },
    
    // Clear filters
    clearFilters: (state) => {
      state.filters = initialState.filters;
      state.currentPage = 1;
    },
    
    // Set sorting
    setSorting: (state, action) => {
      const { sortBy, sortOrder } = action.payload;
      state.sortBy = sortBy;
      state.sortOrder = sortOrder;
    },
    
    // Set page
    setPage: (state, action) => {
      state.currentPage = action.payload;
    },
    
    // Clear error
    clearError: (state) => {
      state.error = null;
      state.validationErrors = {};
    },
    
    // Set validation errors
    setValidationErrors: (state, action) => {
      state.validationErrors = action.payload;
    },
    
    // Update assessment in list
    updateAssessmentInList: (state, action) => {
      const { id, data } = action.payload;
      const index = state.assessments.findIndex(assessment => assessment._id === id);
      if (index !== -1) {
        state.assessments[index] = { ...state.assessments[index], ...data };
      }
    },
    
    // Remove assessment from list
    removeAssessmentFromList: (state, action) => {
      const id = action.payload;
      state.assessments = state.assessments.filter(assessment => assessment._id !== id);
      state.totalAssessments = Math.max(0, state.totalAssessments - 1);
    },
    
    // Add assessment to list
    addAssessmentToList: (state, action) => {
      state.assessments.unshift(action.payload);
      state.totalAssessments += 1;
    },
    
    // Update selected assessment
    updateSelectedAssessment: (state, action) => {
      if (state.selectedAssessment) {
        state.selectedAssessment = { ...state.selectedAssessment, ...action.payload };
      }
    }
  },
  
  extraReducers: (builder) => {
    // Fetch assessments
    builder
      .addCase(fetchAssessments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAssessments.fulfilled, (state, action) => {
        state.loading = false;
        state.assessments = action.payload.docs || action.payload.data || [];
        state.totalAssessments = action.payload.totalDocs || action.payload.total || 0;
        state.totalPages = action.payload.totalPages || Math.ceil(state.totalAssessments / (action.payload.limit || 20));
        state.currentPage = action.payload.page || 1;
        state.lastUpdated = new Date().toISOString();
      })
      .addCase(fetchAssessments.rejected, (state, action) => {
        state.loading = false;
        state.error = { message: action.payload };
      })
      
    // Fetch single assessment
      .addCase(fetchAssessment.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAssessment.fulfilled, (state, action) => {
        state.loading = false;
        state.selectedAssessment = action.payload.data || action.payload;
      })
      .addCase(fetchAssessment.rejected, (state, action) => {
        state.loading = false;
        state.error = { message: action.payload };
        state.selectedAssessment = null;
      })
      
    // Create assessment
      .addCase(createAssessment.pending, (state) => {
        state.creating = true;
        state.error = null;
        state.validationErrors = {};
      })
      .addCase(createAssessment.fulfilled, (state, action) => {
        state.creating = false;
        const newAssessment = action.payload.data || action.payload;
        state.assessments.unshift(newAssessment);
        state.totalAssessments += 1;
        state.selectedAssessment = newAssessment;
      })
      .addCase(createAssessment.rejected, (state, action) => {
        state.creating = false;
        state.error = { message: action.payload };
      })
      
    // Update assessment
      .addCase(updateAssessment.pending, (state) => {
        state.updating = true;
        state.error = null;
        state.validationErrors = {};
      })
      .addCase(updateAssessment.fulfilled, (state, action) => {
        state.updating = false;
        const updatedAssessment = action.payload.data || action.payload;
        
        // Update in list
        const index = state.assessments.findIndex(a => a._id === updatedAssessment._id);
        if (index !== -1) {
          state.assessments[index] = updatedAssessment;
        }
        
        // Update selected assessment
        if (state.selectedAssessment && state.selectedAssessment._id === updatedAssessment._id) {
          state.selectedAssessment = updatedAssessment;
        }
      })
      .addCase(updateAssessment.rejected, (state, action) => {
        state.updating = false;
        state.error = { message: action.payload };
      })
      
    // Delete assessment
      .addCase(deleteAssessment.pending, (state) => {
        state.deleting = true;
        state.error = null;
      })
      .addCase(deleteAssessment.fulfilled, (state, action) => {
        state.deleting = false;
        const deletedId = action.payload;
        
        // Remove from list
        state.assessments = state.assessments.filter(a => a._id !== deletedId);
        state.totalAssessments = Math.max(0, state.totalAssessments - 1);
        
        // Clear selected if it was deleted
        if (state.selectedAssessment && state.selectedAssessment._id === deletedId) {
          state.selectedAssessment = null;
        }
      })
      .addCase(deleteAssessment.rejected, (state, action) => {
        state.deleting = false;
        state.error = { message: action.payload };
      })
      
    // Analyze assessment
      .addCase(analyzeAssessment.pending, (state) => {
        state.analyzing = true;
        state.error = null;
      })
      .addCase(analyzeAssessment.fulfilled, (state, action) => {
        state.analyzing = false;
        const { id, analysis } = action.payload;
        
        // Update in list
        const index = state.assessments.findIndex(a => a._id === id);
        if (index !== -1) {
          state.assessments[index] = { 
            ...state.assessments[index], 
            aiAnalysis: analysis.data,
            status: 'analyzed'
          };
        }
        
        // Update selected assessment
        if (state.selectedAssessment && state.selectedAssessment._id === id) {
          state.selectedAssessment = { 
            ...state.selectedAssessment, 
            aiAnalysis: analysis.data,
            status: 'analyzed'
          };
        }
      })
      .addCase(analyzeAssessment.rejected, (state, action) => {
        state.analyzing = false;
        state.error = { message: action.payload };
      })
      
    // Add comment
      .addCase(addComment.fulfilled, (state, action) => {
        const { assessmentId, comment } = action.payload;
        
        // Update selected assessment
        if (state.selectedAssessment && state.selectedAssessment._id === assessmentId) {
          if (!state.selectedAssessment.comments) {
            state.selectedAssessment.comments = [];
          }
          state.selectedAssessment.comments.push(comment.data || comment);
        }
      })
      
    // Bulk update status
      .addCase(bulkUpdateStatus.pending, (state) => {
        state.updating = true;
        state.error = null;
      })
      .addCase(bulkUpdateStatus.fulfilled, (state, action) => {
        state.updating = false;
        const { assessmentIds, status } = action.payload;
        
        // Update assessments in list
        state.assessments.forEach(assessment => {
          if (assessmentIds.includes(assessment._id)) {
            assessment.status = status;
          }
        });
      })
      .addCase(bulkUpdateStatus.rejected, (state, action) => {
        state.updating = false;
        state.error = { message: action.payload };
      })
      
    // Export assessments
      .addCase(exportAssessments.pending, (state) => {
        state.exporting = true;
        state.error = null;
      })
      .addCase(exportAssessments.fulfilled, (state) => {
        state.exporting = false;
      })
      .addCase(exportAssessments.rejected, (state, action) => {
        state.exporting = false;
        state.error = { message: action.payload };
      })
      
    // Get assessment stats
      .addCase(getAssessmentStats.fulfilled, (state, action) => {
        const statsData = action.payload.data || action.payload;
        state.stats = {
          total: statsData.total || 0,
          completed: statsData.completed || 0,
          pending: statsData.pending || 0,
          overdue: statsData.overdue || 0,
          averageScore: statsData.averageScore || 0,
          completionRate: statsData.completionRate || 0,
          ...statsData
        };
      });
  }
});

// Export actions
export const {
  clearAssessments,
  setFilters,
  clearFilters,
  setSorting,
  setPage,
  clearError,
  setValidationErrors,
  updateAssessmentInList,
  removeAssessmentFromList,
  addAssessmentToList,
  updateSelectedAssessment
} = assessmentSlice.actions;

// Selectors
export const selectAssessments = (state) => state.assessments.assessments;
export const selectSelectedAssessment = (state) => state.assessments.selectedAssessment;
export const selectAssessmentStats = (state) => state.assessments.stats;
export const selectAssessmentLoading = (state) => state.assessments.loading;
export const selectAssessmentError = (state) => state.assessments.error;
export const selectAssessmentFilters = (state) => state.assessments.filters;
export const selectPaginationInfo = (state) => ({
  currentPage: state.assessments.currentPage,
  totalPages: state.assessments.totalPages,
  totalAssessments: state.assessments.totalAssessments
});

// Export reducer
export default assessmentSlice.reducer;