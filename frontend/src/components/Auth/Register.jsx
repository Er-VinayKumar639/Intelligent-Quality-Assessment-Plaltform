import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Paper, TextField, Button, Typography, Box, Alert,
  IconButton, InputAdornment, Container, Divider, CircularProgress,
  FormControl, InputLabel, Select, MenuItem
} from '@mui/material';
import {
  Visibility, VisibilityOff, Person, Email, Lock, Business, PersonAdd
} from '@mui/icons-material';
import { toast } from 'react-hot-toast';
import {
  register as registerThunk,
  clearError,
  selectRegisterLoading,
  selectRegisterError
} from '../../store/slices/userSlice';

const departments = [
  'Manufacturing',
  'Quality Assurance',
  'Engineering',
  'Operations',
  'Management',
  'R&D',
  'Supply Chain',
  'Other'
];

export default function Register() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const loading = useSelector(selectRegisterLoading);
  const error = useSelector(selectRegisterError);

  const [formData, setFormData] = useState({
    name: '', email: '', department: '', password: '', confirmPassword: ''
  });
  const [showPass, setShowPass] = useState({ pwd: false, confirm: false });
  const [formErrors, setFormErrors] = useState({});

  const validateForm = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Name is required';
    if (!formData.email) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Email is invalid';
    if (!formData.department) errs.department = 'Select a department';
    if (!formData.password || formData.password.length < 6) errs.password = 'Password too short';
    if (formData.password !== formData.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    setFormErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleChange = field => e => {
    setFormData({ ...formData, [field]: e.target.value });
    if (formErrors[field]) setFormErrors({ ...formErrors, [field]: '' });
    if (error) dispatch(clearError());
  };

  const handleSubmit = async e => {
    e.preventDefault();
    if (!validateForm()) return;
    try {
      dispatch(clearError());
      const { confirmPassword, ...payload } = formData;
      await dispatch(registerThunk(payload)).unwrap();
      toast.success('Registration successful! Please login.');
      navigate('/login');
    } catch (err) {
      toast.error(err || 'Registration failed.');
    }
  };

  return (
    <Container component="main" maxWidth="sm">
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', justifyContent: 'center', py: 3 }}>
        <Paper sx={{ p: 4, mx: 2 }}>
          <Box textAlign="center" mb={3}>
            <PersonAdd sx={{ fontSize: 48, color: 'primary.main' }} />
            <Typography variant="h4" gutterBottom>Create Account</Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => dispatch(clearError())}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit}>
            <TextField
              fullWidth label="Full Name" margin="normal"
              value={formData.name} onChange={handleChange('name')}
              error={!!formErrors.name} helperText={formErrors.name}
              disabled={loading}
              InputProps={{
                startAdornment: (<InputAdornment position="start"><Person color="action" /></InputAdornment>)
              }}
            />

            <TextField
              fullWidth label="Email" type="email" margin="normal"
              value={formData.email} onChange={handleChange('email')}
              error={!!formErrors.email} helperText={formErrors.email}
              disabled={loading}
              InputProps={{
                startAdornment: (<InputAdornment position="start"><Email color="action" /></InputAdornment>)
              }}
            />

            <FormControl fullWidth margin="normal" disabled={loading} error={!!formErrors.department}>
              <InputLabel>Department</InputLabel>
              <Select
                value={formData.department}
                onChange={handleChange('department')}
                startAdornment={<InputAdornment position="start"><Business color="action" /></InputAdornment>}
              >
                {departments.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
              </Select>
              {formErrors.department && <Typography variant="caption" color="error">{formErrors.department}</Typography>}
            </FormControl>

            <TextField
              fullWidth label="Password" margin="normal"
              type={showPass.pwd ? 'text' : 'password'}
              value={formData.password} onChange={handleChange('password')}
              error={!!formErrors.password} helperText={formErrors.password}
              disabled={loading}
              InputProps={{
                startAdornment: (<InputAdornment position="start"><Lock color="action" /></InputAdornment>),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPass(ps => ({ ...ps, pwd: !ps.pwd }))}>
                      {showPass.pwd ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                )
              }}
            />

            <TextField
              fullWidth label="Confirm Password" margin="normal"
              type={showPass.confirm ? 'text' : 'password'}
              value={formData.confirmPassword} onChange={handleChange('confirmPassword')}
              error={!!formErrors.confirmPassword} helperText={formErrors.confirmPassword}
              disabled={loading}
              InputProps={{
                startAdornment: (<InputAdornment position="start"><Lock color="action" /></InputAdornment>),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton onClick={() => setShowPass(ps => ({ ...ps, confirm: !ps.confirm }))}>
                      {showPass.confirm ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                )
              }}
            />

            <Button
              type="submit" fullWidth variant="contained" sx={{ mt: 3, py: 1.5 }}
              disabled={loading}
            >
              {loading ? <CircularProgress size={24} /> : 'Register'}
            </Button>
          </Box>

          <Divider sx={{ my: 2 }}>OR</Divider>
          <Typography align="center">
            Already have an account? <Link to="/login">Sign In</Link>
          </Typography>
        </Paper>
      </Box>
    </Container>
  );
}
