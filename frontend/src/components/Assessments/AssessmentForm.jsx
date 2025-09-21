import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Container,
  Paper,
  Typography,
  Box,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
  Chip,
  IconButton,
  Alert,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent,
  Slider,
  Switch,
  FormControlLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  LinearProgress,
  Divider,
  Autocomplete
} from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import {
  Save as SaveIcon,
  Cancel as CancelIcon,
  Add as AddIcon,
  Delete as DeleteIcon,
  Preview as PreviewIcon,
  Send as SendIcon,
  Check as CheckIcon,
  Warning as WarningIcon
} from '@mui/icons-material';

import { 
  createAssessment, 
  updateAssessment, 
  fetchAssessment 
} from '../../store/slices/assessmentSlice';
import { validateAssessment } from '../../utils/validators';
import { CONSTANTS } from '../../utils/helpers';

const AssessmentForm = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const { loading, error } = useSelector((state) => state.assessments);

  const isEditing = Boolean(id);
  const [activeStep, setActiveStep] = useState(0);
  const [validationErrors, setValidationErrors] = useState({});
  const [previewOpen, setPreviewOpen] = useState(false);
  const [unsavedChanges, setUnsavedChanges] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    type: '',
    department: user.department || '',
    description: '',
    priority: 'medium',
    dueDate: null,
    criteria: [],
    metrics: {
      efficiency: null,
      reliability: null,
      performance: null,
      safety: null,
      usability: null
    },
    tags: [],
    status: 'draft'
  });

  const [newCriterion, setNewCriterion] = useState('');
  const [newTag, setNewTag] = useState('');

  const steps = [
    'Basic Information',
    'Assessment Criteria',
    'Quality Metrics',
    'Review & Submit'
  ];

  // Load existing assessment if editing
  useEffect(() => {
    if (isEditing && id) {
      loadAssessment();
    }
  }, [id]);

  // Warn about unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (unsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [unsavedChanges]);

  const loadAssessment = async () => {
    try {
      const result = await dispatch(fetchAssessment(id)).unwrap();
      setFormData({
        title: result.title || '',
        type: result.type || '',
        department: result.department || '',
        description: result.description || '',
        priority: result.priority || 'medium',
        dueDate: result.dueDate ? new Date(result.dueDate) : null,
        criteria: result.criteria || [],
        metrics: {
          efficiency: result.metrics?.efficiency || null,
          reliability: result.metrics?.reliability || null,
          performance: result.metrics?.performance || null,
          safety: result.metrics?.safety || null,
          usability: result.metrics?.usability || null
        },
        tags: result.tags || [],
        status: result.status || 'draft'
      });
    } catch (error) {
      console.error('Failed to load assessment:', error);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    setUnsavedChanges(true);
    
    // Clear validation error for this field
    if (validationErrors[field]) {
      setValidationErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  const handleMetricChange = (metric, value) => {
    setFormData(prev => ({
      ...prev,
      metrics: {
        ...prev.metrics,
        [metric]: value / 100 // Convert percentage to decimal
      }
    }));
    setUnsavedChanges(true);
  };

  const handleAddCriterion = () => {
    if (newCriterion.trim() && !formData.criteria.includes(newCriterion.trim())) {
      setFormData(prev => ({
        ...prev,
        criteria: [...prev.criteria, newCriterion.trim()]
      }));
      setNewCriterion('');
      setUnsavedChanges(true);
    }
  };

  const handleRemoveCriterion = (index) => {
    setFormData(prev => ({
      ...prev,
      criteria: prev.criteria.filter((_, i) => i !== index)
    }));
    setUnsavedChanges(true);
  };

  const handleAddTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim().toLowerCase())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim().toLowerCase()]
      }));
      setNewTag('');
      setUnsavedChanges(true);
    }
  };

  const handleRemoveTag = (index) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter((_, i) => i !== index)
    }));
    setUnsavedChanges(true);
  };

  const validateCurrentStep = () => {
    const errors = {};

    switch (activeStep) {
      case 0: // Basic Information
        if (!formData.title.trim()) errors.title = 'Title is required';
        if (!formData.type) errors.type = 'Assessment type is required';
        if (!formData.department) errors.department = 'Department is required';
        break;
      
      case 1: // Assessment Criteria
        if (formData.criteria.length === 0) {
          errors.criteria = 'At least one criterion is required';
        }
        break;
      
      case 2: // Quality Metrics
        // Metrics are optional but validate format if provided
        Object.keys(formData.metrics).forEach(metric => {
          const value = formData.metrics[metric];
          if (value !== null && (value < 0 || value > 1)) {
            errors[`metrics.${metric}`] = 'Metric value must be between 0 and 1';
          }
        });
        break;
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setActiveStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setActiveStep(prev => prev - 1);
  };

  const handleSaveDraft = async () => {
    const validation = validateAssessment(formData);
    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      return;
    }

    try {
      const assessmentData = {
        ...formData,
        status: 'draft'
      };

      if (isEditing) {
        await dispatch(updateAssessment({ id, data: assessmentData })).unwrap();
      } else {
        await dispatch(createAssessment(assessmentData)).unwrap();
      }

      setUnsavedChanges(false);
      navigate('/assessments');
    } catch (error) {
      console.error('Failed to save assessment:', error);
    }
  };

  const handleSubmit = async () => {
    const validation = validateAssessment(formData);
    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      return;
    }

    try {
      const assessmentData = {
        ...formData,
        status: 'scheduled'
      };

      if (isEditing) {
        await dispatch(updateAssessment({ id, data: assessmentData })).unwrap();
      } else {
        await dispatch(createAssessment(assessmentData)).unwrap();
      }

      setUnsavedChanges(false);
      navigate('/assessments');
    } catch (error) {
      console.error('Failed to submit assessment:', error);
    }
  };

  const handleCancel = () => {
    if (unsavedChanges) {
      if (window.confirm('You have unsaved changes. Are you sure you want to leave?')) {
        navigate('/assessments');
      }
    } else {
      navigate('/assessments');
    }
  };

  const renderBasicInformation = () => (
    <Box>
      <Grid container spacing={3}>
        <Grid item xs={12}>
          <TextField
            fullWidth
            label="Assessment Title"
            value={formData.title}
            onChange={(e) => handleInputChange('title', e.target.value)}
            error={!!validationErrors.title}
            helperText={validationErrors.title}
            required
          />
        </Grid>

        <Grid item xs={12} md={6}>
          <FormControl fullWidth error={!!validationErrors.type} required>
            <InputLabel>Assessment Type</InputLabel>
            <Select
              value={formData.type}
              onChange={(e) => handleInputChange('type', e.target.value)}
              label="Assessment Type"
            >
              {Object.values(CONSTANTS.ASSESSMENT_TYPES).map(type => (
                <MenuItem key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </MenuItem>
              ))}
            </Select>
            {validationErrors.type && (
              <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
                {validationErrors.type}
              </Typography>
            )}
          </FormControl>
        </Grid>

        <Grid item xs={12} md={6}>
          <FormControl fullWidth error={!!validationErrors.department} required>
            <InputLabel>Department</InputLabel>
            <Select
              value={formData.department}
              onChange={(e) => handleInputChange('department', e.target.value)}
              label="Department"
              disabled={user.role !== 'admin'}
            >
              {CONSTANTS.DEPARTMENTS.map(dept => (
                <MenuItem key={dept} value={dept}>
                  {dept}
                </MenuItem>
              ))}
            </Select>
            {validationErrors.department && (
              <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>
                {validationErrors.department}
              </Typography>
            )}
          </FormControl>
        </Grid>

        <Grid item xs={12} md={6}>
          <FormControl fullWidth>
            <InputLabel>Priority</InputLabel>
            <Select
              value={formData.priority}
              onChange={(e) => handleInputChange('priority', e.target.value)}
              label="Priority"
            >
              {Object.values(CONSTANTS.PRIORITIES).map(priority => (
                <MenuItem key={priority} value={priority}>
                  {priority.charAt(0).toUpperCase() + priority.slice(1)}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        <Grid item xs={12} md={6}>
          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <DatePicker
              label="Due Date"
              value={formData.dueDate}
              onChange={(date) => handleInputChange('dueDate', date)}
              renderInput={(params) => <TextField {...params} fullWidth />}
              minDate={new Date()}
            />
          </LocalizationProvider>
        </Grid>

        <Grid item xs={12}>
          <TextField
            fullWidth
            multiline
            rows={4}
            label="Description"
            value={formData.description}
            onChange={(e) => handleInputChange('description', e.target.value)}
            helperText="Provide a detailed description of what this assessment covers"
          />
        </Grid>
      </Grid>
    </Box>
  );

  const renderCriteria = () => (
    <Box>
      <Typography variant="h6" gutterBottom>
        Assessment Criteria
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Define the specific criteria that will be evaluated in this assessment.
      </Typography>

      {validationErrors.criteria && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {validationErrors.criteria}
        </Alert>
      )}

      <Box sx={{ mb: 3 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs>
            <TextField
              fullWidth
              label="Add Criterion"
              value={newCriterion}
              onChange={(e) => setNewCriterion(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddCriterion()}
              placeholder="e.g., Product meets specification requirements"
            />
          </Grid>
          <Grid item>
            <Button
              variant="outlined"
              startIcon={<AddIcon />}
              onClick={handleAddCriterion}
              disabled={!newCriterion.trim()}
            >
              Add
            </Button>
          </Grid>
        </Grid>
      </Box>

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {formData.criteria.map((criterion, index) => (
          <Chip
            key={index}
            label={criterion}
            onDelete={() => handleRemoveCriterion(index)}
            color="primary"
            variant="outlined"
          />
        ))}
      </Box>

      {formData.criteria.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography variant="body2" color="text.secondary">
            No criteria added yet. Add at least one criterion to continue.
          </Typography>
        </Box>
      )}
    </Box>
  );

  const renderMetrics = () => (
    <Box>
      <Typography variant="h6" gutterBottom>
        Quality Metrics
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Set target values for quality metrics. These are optional but help with AI analysis.
      </Typography>

      <Grid container spacing={3}>
        {Object.keys(formData.metrics).map(metric => (
          <Grid item xs={12} md={6} key={metric}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="subtitle1" gutterBottom>
                  {metric.charAt(0).toUpperCase() + metric.slice(1)}
                </Typography>
                
                <Box sx={{ px: 2 }}>
                  <Slider
                    value={formData.metrics[metric] ? formData.metrics[metric] * 100 : 0}
                    onChange={(_, value) => handleMetricChange(metric, value)}
                    valueLabelDisplay="auto"
                    valueLabelFormat={(value) => `${value}%`}
                    marks={[
                      { value: 0, label: '0%' },
                      { value: 50, label: '50%' },
                      { value: 100, label: '100%' }
                    ]}
                  />
                </Box>

                <Box sx={{ mt: 1 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    inputProps={{ min: 0, max: 100 }}
                    value={formData.metrics[metric] ? Math.round(formData.metrics[metric] * 100) : ''}
                    onChange={(e) => handleMetricChange(metric, parseFloat(e.target.value) || 0)}
                    placeholder="Enter percentage"
                    InputProps={{ endAdornment: '%' }}
                  />
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>
    </Box>
  );

  const renderReview = () => (
    <Box>
      <Typography variant="h6" gutterBottom>
        Review Assessment
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Please review all details before submitting.
      </Typography>

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>
                Basic Information
              </Typography>
              <Box sx={{ display: 'grid', gap: 1 }}>
                <Box><strong>Title:</strong> {formData.title}</Box>
                <Box><strong>Type:</strong> {formData.type}</Box>
                <Box><strong>Department:</strong> {formData.department}</Box>
                <Box><strong>Priority:</strong> {formData.priority}</Box>
                {formData.dueDate && (
                  <Box><strong>Due Date:</strong> {formData.dueDate.toLocaleDateString()}</Box>
                )}
                {formData.description && (
                  <Box><strong>Description:</strong> {formData.description}</Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>
                Criteria ({formData.criteria.length})
              </Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                {formData.criteria.map((criterion, index) => (
                  <Chip key={index} label={criterion} size="small" />
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="subtitle1" gutterBottom>
                Quality Metrics
              </Typography>
              {Object.entries(formData.metrics).map(([metric, value]) => (
                value !== null && (
                  <Box key={metric} sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="body2">{metric}:</Typography>
                    <Typography variant="body2">{Math.round(value * 100)}%</Typography>
                  </Box>
                )
              ))}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );

  const renderStepContent = () => {
    switch (activeStep) {
      case 0:
        return renderBasicInformation();
      case 1:
        return renderCriteria();
      case 2:
        return renderMetrics();
      case 3:
        return renderReview();
      default:
        return null;
    }
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ py: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h4">
            {isEditing ? 'Edit Assessment' : 'Create New Assessment'}
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button
              variant="outlined"
              startIcon={<PreviewIcon />}
              onClick={() => setPreviewOpen(true)}
              disabled={activeStep < 3}
            >
              Preview
            </Button>
            <Button
              variant="outlined"
              onClick={handleCancel}
              startIcon={<CancelIcon />}
            >
              Cancel
            </Button>
          </Box>
        </Box>

        {/* Progress Indicator */}
        {loading && <LinearProgress sx={{ mb: 2 }} />}

        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error.message || 'An error occurred'}
          </Alert>
        )}

        {/* Stepper */}
        <Paper sx={{ p: 3, mb: 3 }}>
          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {/* Step Content */}
          <Box sx={{ minHeight: 400 }}>
            {renderStepContent()}
          </Box>

          <Divider sx={{ my: 3 }} />

          {/* Navigation Buttons */}
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button
              disabled={activeStep === 0}
              onClick={handleBack}
            >
              Back
            </Button>

            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                variant="outlined"
                startIcon={<SaveIcon />}
                onClick={handleSaveDraft}
                disabled={loading}
              >
                Save Draft
              </Button>

              {activeStep === steps.length - 1 ? (
                <Button
                  variant="contained"
                  startIcon={<SendIcon />}
                  onClick={handleSubmit}
                  disabled={loading}
                >
                  Submit Assessment
                </Button>
              ) : (
                <Button
                  variant="contained"
                  onClick={handleNext}
                  disabled={loading}
                >
                  Next
                </Button>
              )}
            </Box>
          </Box>
        </Paper>

        {/* Preview Dialog */}
        <Dialog open={previewOpen} onClose={() => setPreviewOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>Assessment Preview</DialogTitle>
          <DialogContent>
            {renderReview()}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setPreviewOpen(false)}>Close</Button>
          </DialogActions>
        </Dialog>
      </Box>
    </Container>
  );
};

export default AssessmentForm;