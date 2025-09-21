import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Container, Paper, Typography, Box, Grid, TextField,
  Button, Avatar, Divider, Alert, CircularProgress, Chip, Card, CardContent, List, ListItem, ListItemIcon, ListItemText, InputAdornment, IconButton
} from '@mui/material';
import {
  Edit, Save, Cancel, Person, Email, Business,
  Security, Visibility, VisibilityOff, CalendarToday, Assessment, TrendingUp
} from '@mui/icons-material';
import { toast } from 'react-hot-toast';
import {
  getProfile as getProfileThunk,
  updateProfile as updateProfileThunk,
  clearError,
  selectProfileLoading,
  selectProfileError,
  selectUser
} from '../../store/slices/userSlice';

export default function Profile() {
  const dispatch = useDispatch();
  const user = useSelector(selectUser);
  const loading = useSelector(selectProfileLoading);
  const error = useSelector(selectProfileError);

  const [editing, setEditing] = useState(false);
  const [changingPwd, setChangingPwd] = useState(false);
  const [showPwd, setShowPwd] = useState({ curr: false, new: false, confirm: false });
  const [formData, setFormData] = useState({ name: '', email: '', department: '', currentPassword: '', newPassword: '', confirmPassword: '' });
  const [formErrors, setFormErrors] = useState({});

  const userStats = { joinDate: '2024-01-15', total: 24, completed: 18, avgScore: 87.5 };

  useEffect(() => {
    dispatch(getProfileThunk());
  }, [dispatch]);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        email: user.email || '',
        department: user.department || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
    }
  }, [user]);

  const validateForm = () => {
    const errs = {};
    if (!formData.name.trim()) errs.name = 'Name is required';
    if (!formData.email) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Email is invalid';
    if (!formData.department) errs.department = 'Department is required';
    if (changingPwd) {
      if (!formData.currentPassword) errs.currentPassword = 'Current password required';
      if (!formData.newPassword) errs.newPassword = 'New password required';
      if (formData.newPassword !== formData.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    }
    setFormErrors(errs);
    return !Object.keys(errs).length;
  };

  const handleChange = field => e => {
    setFormData({ ...formData, [field]: e.target.value });
    if (formErrors[field]) setFormErrors({ ...formErrors, [field]: '' });
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    try {
      dispatch(clearError());
      const payload = { name: formData.name, email: formData.email, department: formData.department };
      if (changingPwd) {
        payload.currentPassword = formData.currentPassword;
        payload.newPassword = formData.newPassword;
      }
      await dispatch(updateProfileThunk(payload)).unwrap();
      toast.success('Profile updated');
      setEditing(false);
      setChangingPwd(false);
    } catch (err) {
      toast.error(err || 'Update failed');
    }
  };

  const formatJoin = dateStr => new Date(dateStr).toLocaleDateString();

  if (!user || loading) {
    return (
      <Container maxWidth="md" sx={{ py: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Container>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom>User Profile</Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }} onClose={() => dispatch(clearError())}>{error}</Alert>}

      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="h6">Profile Info</Typography>
              {!editing && <Button startIcon={<Edit />} onClick={() => setEditing(true)}>Edit</Button>}
            </Box>

            <Box display="flex" alignItems="center" mb={3}>
              <Avatar sx={{ width: 80, height: 80, mr: 2, bgcolor: 'primary.main' }}>
                {user.name?.charAt(0).toUpperCase()}
              </Avatar>
              <Box>
                <Typography variant="h6">{user.name}</Typography>
                <Typography variant="body2" color="text.secondary">{user.department}</Typography>
              </Box>
            </Box>

            <Grid container spacing={2}>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth label="Full Name"
                  value={formData.name} onChange={handleChange('name')}
                  disabled={!editing}
                  error={!!formErrors.name} helperText={formErrors.name}
                  InputProps={{ startAdornment: (<InputAdornment position="start"><Person color="action" /></InputAdornment>) }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth label="Email"
                  value={formData.email} onChange={handleChange('email')}
                  disabled={!editing}
                  error={!!formErrors.email} helperText={formErrors.email}
                  InputProps={{ startAdornment: (<InputAdornment position="start"><Email color="action" /></InputAdornment>) }}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth label="Department"
                  value={formData.department} onChange={handleChange('department')}
                  disabled={!editing}
                  error={!!formErrors.department} helperText={formErrors.department}
                  InputProps={{ startAdornment: (<InputAdornment position="start"><Business color="action" /></InputAdornment>) }}
                />
              </Grid>
            </Grid>

            {editing && (
              <>
                <Divider sx={{ my: 3 }} />
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                  <Typography variant="subtitle1">Change Password</Typography>
                  <Button onClick={() => setChangingPwd(p => !p)}>
                    {changingPwd ? 'Cancel' : 'Change'}
                  </Button>
                </Box>

                {changingPwd && (
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <TextField
                        fullWidth label="Current Password" type={showPwd.curr ? 'text' : 'password'}
                        value={formData.currentPassword} onChange={handleChange('currentPassword')}
                        error={!!formErrors.currentPassword} helperText={formErrors.currentPassword}
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton onClick={() => setShowPwd(s => ({ ...s, curr: !s.curr }))}>
                                {showPwd.curr ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          )
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth label="New Password" type={showPwd.new ? 'text' : 'password'}
                        value={formData.newPassword} onChange={handleChange('newPassword')}
                        error={!!formErrors.newPassword} helperText={formErrors.newPassword}
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton onClick={() => setShowPwd(s => ({ ...s, new: !s.new }))}>
                                {showPwd.new ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          )
                        }}
                      />
                    </Grid>

                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth label="Confirm Password" type={showPwd.confirm ? 'text' : 'password'}
                        value={formData.confirmPassword} onChange={handleChange('confirmPassword')}
                        error={!!formErrors.confirmPassword} helperText={formErrors.confirmPassword}
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton onClick={() => setShowPwd(s => ({ ...s, confirm: !s.confirm }))}>
                                {showPwd.confirm ? <VisibilityOff /> : <Visibility />}
                              </IconButton>
                            </InputAdornment>
                          )
                        }}
                      />
                    </Grid>
                  </Grid>
                )}

                <Box display="flex" gap={2} mt={3}>
                  <Button
                    variant="contained" startIcon={<Save />}
                    onClick={handleSave} disabled={loading}
                  >
                    {loading ? <CircularProgress size={20} /> : 'Save'}
                  </Button>
                  <Button variant="outlined" startIcon={<Cancel />} onClick={() => { setEditing(false); setChangingPwd(false); }}>
                    Cancel
                  </Button>
                </Box>
              </>
            )}
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, mb: 3 }}>
            <Typography variant="h6" gutterBottom>Account Stats</Typography>
            <List>
              <ListItem>
                <ListItemIcon><CalendarToday color="primary" /></ListItemIcon>
                <ListItemText primary="Joined" secondary={formatJoin(userStats.joinDate)} />
              </ListItem>
              <ListItem>
                <ListItemIcon><Assessment color="primary" /></ListItemIcon>
                <ListItemText primary="Assessments" secondary={userStats.total} />
              </ListItem>
              <ListItem>
                <ListItemIcon><TrendingUp color="primary" /></ListItemIcon>
                <ListItemText primary="Avg Score" secondary={`${userStats.avgScore}%`} />
              </ListItem>
            </List>
          </Paper>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>Activity</Typography>
              <Box display="flex" flexDirection="column" gap={1}>
                <Chip label="Active User" color="success" variant="outlined" />
                <Chip label={`${userStats.completed}/${userStats.total} Completed`} variant="outlined" />
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
);
}
