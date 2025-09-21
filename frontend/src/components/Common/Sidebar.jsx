import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Box,
  Typography,
  Divider,
  Collapse,
  Badge,
  Tooltip,
  useTheme,
  useMediaQuery
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Assessment as AssessmentIcon,
  Analytics as AnalyticsIcon,
  People as PeopleIcon,
  Psychology as PsychologyIcon,
  Timeline as TimelineIcon,
  Visibility as VisibilityIcon,
  Settings as SettingsIcon,
  Help as HelpIcon,
  Logout as LogoutIcon,
  ExpandLess,
  ExpandMore,
  Add as AddIcon,
  List as ListIcon,
  TrendingUp as TrendingUpIcon,
  Assignment as AssignmentIcon,
  AdminPanelSettings as AdminIcon,
  ManageAccounts as ManageIcon,
  NotificationsActive as NotificationsIcon,
  Security as SecurityIcon,
  Storage as StorageIcon
} from '@mui/icons-material';

import { logout } from '../../store/slices/userSlice';
import authService from '../../services/auth';

const SIDEBAR_WIDTH = 280;
const SIDEBAR_COLLAPSED_WIDTH = 64;

const Sidebar = ({ open, onClose, collapsed, onToggleCollapsed }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  const { user } = useSelector((state) => state.user);
  const { totalAssessments, pendingCount } = useSelector((state) => state.assessments);

  const [expandedMenus, setExpandedMenus] = useState({
    assessments: false,
    analytics: false,
    admin: false
  });

  const handleMenuToggle = (menu) => {
    setExpandedMenus(prev => ({
      ...prev,
      [menu]: !prev[menu]
    }));
  };

  const handleNavigation = (path) => {
    navigate(path);
    if (isMobile) {
      onClose();
    }
  };

  const handleLogout = async () => {
    try {
      await dispatch(logout()).unwrap();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const isActive = (path) => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  // Define menu items based on user role
  const getMenuItems = () => {
    const commonItems = [
      {
        id: 'dashboard',
        label: 'Dashboard',
        icon: <DashboardIcon />,
        path: '/dashboard',
        roles: ['admin', 'manager', 'analyst', 'user']
      }
    ];

    const assessmentItems = [
      {
        id: 'assessments',
        label: 'Assessments',
        icon: <AssessmentIcon />,
        roles: ['admin', 'manager', 'analyst', 'user'],
        submenu: [
          {
            id: 'assessments-list',
            label: 'All Assessments',
            icon: <ListIcon />,
            path: '/assessments',
            badge: totalAssessments,
            roles: ['admin', 'manager', 'analyst', 'user']
          },
          {
            id: 'assessments-new',
            label: 'Create New',
            icon: <AddIcon />,
            path: '/assessments/new',
            roles: ['admin', 'manager', 'analyst', 'user']
          },
          {
            id: 'assessments-pending',
            label: 'Pending Review',
            icon: <AssignmentIcon />,
            path: '/assessments?status=pending',
            badge: pendingCount,
            roles: ['admin', 'manager']
          }
        ]
      }
    ];

    const analyticsItems = [
      {
        id: 'analytics',
        label: 'Analytics',
        icon: <AnalyticsIcon />,
        roles: ['admin', 'manager', 'analyst'],
        submenu: [
          {
            id: 'ai-insights',
            label: 'AI Insights',
            icon: <PsychologyIcon />,
            path: '/analytics/insights',
            roles: ['admin', 'manager', 'analyst']
          },
          {
            id: 'trend-analysis',
            label: 'Trend Analysis',
            icon: <TrendingUpIcon />,
            path: '/analytics/trends',
            roles: ['admin', 'manager', 'analyst']
          },
          {
            id: 'predictive-view',
            label: 'Predictive Analytics',
            icon: <VisibilityIcon />,
            path: '/analytics/predictions',
            roles: ['admin', 'manager', 'analyst']
          }
        ]
      }
    ];

    const adminItems = [
      {
        id: 'admin',
        label: 'Administration',
        icon: <AdminIcon />,
        roles: ['admin'],
        submenu: [
          {
            id: 'users',
            label: 'User Management',
            icon: <PeopleIcon />,
            path: '/admin/users',
            roles: ['admin']
          },
          {
            id: 'settings',
            label: 'System Settings',
            icon: <SettingsIcon />,
            path: '/admin/settings',
            roles: ['admin']
          },
          {
            id: 'security',
            label: 'Security',
            icon: <SecurityIcon />,
            path: '/admin/security',
            roles: ['admin']
          },
          {
            id: 'data-management',
            label: 'Data Management',
            icon: <StorageIcon />,
            path: '/admin/data',
            roles: ['admin']
          }
        ]
      }
    ];

    const managerItems = [
      {
        id: 'management',
        label: 'Management',
        icon: <ManageIcon />,
        roles: ['manager'],
        submenu: [
          {
            id: 'team-overview',
            label: 'Team Overview',
            icon: <PeopleIcon />,
            path: '/management/team',
            roles: ['manager']
          },
          {
            id: 'department-analytics',
            label: 'Department Analytics',
            icon: <AnalyticsIcon />,
            path: '/management/analytics',
            roles: ['manager']
          }
        ]
      }
    ];

    const utilityItems = [
      {
        id: 'notifications',
        label: 'Notifications',
        icon: <NotificationsIcon />,
        path: '/notifications',
        roles: ['admin', 'manager', 'analyst', 'user']
      },
      {
        id: 'help',
        label: 'Help & Support',
        icon: <HelpIcon />,
        path: '/help',
        roles: ['admin', 'manager', 'analyst', 'user']
      }
    ];

    let allItems = [...commonItems, ...assessmentItems, ...analyticsItems];

    if (user?.role === 'admin') {
      allItems = [...allItems, ...adminItems];
    }

    if (user?.role === 'manager') {
      allItems = [...allItems, ...managerItems];
    }

    allItems = [...allItems, ...utilityItems];

    return allItems.filter(item => 
      !item.roles || item.roles.includes(user?.role)
    );
  };

  const renderMenuItem = (item) => {
    const hasSubmenu = item.submenu && item.submenu.length > 0;
    const isExpanded = expandedMenus[item.id];
    const showBadge = item.badge && item.badge > 0;

    if (hasSubmenu) {
      return (
        <React.Fragment key={item.id}>
          <ListItem disablePadding>
            <ListItemButton
              onClick={() => handleMenuToggle(item.id)}
              sx={{
                minHeight: 48,
                px: 2.5,
                py: 1,
                borderRadius: 1,
                mx: 1,
                '&:hover': {
                  backgroundColor: 'action.hover'
                }
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 40,
                  color: 'text.secondary'
                }}
              >
                {showBadge ? (
                  <Badge badgeContent={item.badge} color="primary">
                    {item.icon}
                  </Badge>
                ) : (
                  item.icon
                )}
              </ListItemIcon>
              {!collapsed && (
                <>
                  <ListItemText 
                    primary={item.label}
                    primaryTypographyProps={{
                      fontSize: '0.875rem',
                      fontWeight: 500
                    }}
                  />
                  {isExpanded ? <ExpandLess /> : <ExpandMore />}
                </>
              )}
            </ListItemButton>
          </ListItem>
          
          {!collapsed && (
            <Collapse in={isExpanded} timeout="auto" unmountOnExit>
              <List component="div" disablePadding>
                {item.submenu
                  .filter(subItem => !subItem.roles || subItem.roles.includes(user?.role))
                  .map(subItem => (
                    <ListItem key={subItem.id} disablePadding>
                      <ListItemButton
                        onClick={() => handleNavigation(subItem.path)}
                        selected={isActive(subItem.path)}
                        sx={{
                          pl: 4,
                          py: 0.75,
                          minHeight: 40,
                          borderRadius: 1,
                          mx: 1,
                          '&.Mui-selected': {
                            backgroundColor: 'primary.main',
                            color: 'primary.contrastText',
                            '& .MuiListItemIcon-root': {
                              color: 'primary.contrastText'
                            },
                            '&:hover': {
                              backgroundColor: 'primary.dark'
                            }
                          }
                        }}
                      >
                        <ListItemIcon
                          sx={{
                            minWidth: 32,
                            color: isActive(subItem.path) ? 'primary.contrastText' : 'text.secondary'
                          }}
                        >
                          {subItem.badge && subItem.badge > 0 ? (
                            <Badge badgeContent={subItem.badge} color="secondary">
                              {subItem.icon}
                            </Badge>
                          ) : (
                            subItem.icon
                          )}
                        </ListItemIcon>
                        <ListItemText 
                          primary={subItem.label}
                          primaryTypographyProps={{
                            fontSize: '0.8125rem'
                          }}
                        />
                      </ListItemButton>
                    </ListItem>
                  ))}
              </List>
            </Collapse>
          )}
        </React.Fragment>
      );
    }

    const menuItem = (
      <ListItem key={item.id} disablePadding>
        <Tooltip title={collapsed ? item.label : ''} placement="right">
          <ListItemButton
            onClick={() => handleNavigation(item.path)}
            selected={isActive(item.path)}
            sx={{
              minHeight: 48,
              px: 2.5,
              py: 1,
              borderRadius: 1,
              mx: 1,
              '&.Mui-selected': {
                backgroundColor: 'primary.main',
                color: 'primary.contrastText',
                '& .MuiListItemIcon-root': {
                  color: 'primary.contrastText'
                },
                '&:hover': {
                  backgroundColor: 'primary.dark'
                }
              }
            }}
          >
            <ListItemIcon
              sx={{
                minWidth: 40,
                color: isActive(item.path) ? 'primary.contrastText' : 'text.secondary'
              }}
            >
              {showBadge ? (
                <Badge badgeContent={item.badge} color="primary">
                  {item.icon}
                </Badge>
              ) : (
                item.icon
              )}
            </ListItemIcon>
            {!collapsed && (
              <ListItemText 
                primary={item.label}
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                  fontWeight: 500
                }}
              />
            )}
          </ListItemButton>
        </Tooltip>
      </ListItem>
    );

    return menuItem;
  };

  const drawerContent = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
        {!collapsed ? (
          <Box>
            <Typography variant="h6" fontWeight="bold" color="primary">
              Quality Platform
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Intelligent Assessment
            </Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Typography variant="h6" fontWeight="bold" color="primary">
              QP
            </Typography>
          </Box>
        )}
      </Box>

      {/* User Info */}
      {!collapsed && user && (
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                backgroundColor: 'primary.main',
                color: 'primary.contrastText',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.875rem',
                fontWeight: 'bold'
              }}
            >
              {authService.getUserInitials()}
            </Box>
            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
              <Typography variant="body2" fontWeight="medium" noWrap>
                {user.name}
              </Typography>
              <Typography variant="caption" color="text.secondary" noWrap>
                {user.role} • {user.department}
              </Typography>
            </Box>
          </Box>
        </Box>
      )}

      {/* Navigation Menu */}
      <Box sx={{ flexGrow: 1, py: 1 }}>
        <List>
          {getMenuItems().map(renderMenuItem)}
        </List>
      </Box>

      {/* Footer */}
      <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
        <List>
          <ListItem disablePadding>
            <Tooltip title={collapsed ? 'Logout' : ''} placement="right">
              <ListItemButton
                onClick={handleLogout}
                sx={{
                  minHeight: 48,
                  px: 2.5,
                  py: 1,
                  borderRadius: 1,
                  mx: 1,
                  color: 'error.main',
                  '&:hover': {
                    backgroundColor: 'error.light',
                    color: 'error.contrastText'
                  }
                }}
              >
                <ListItemIcon
                  sx={{
                    minWidth: 40,
                    color: 'inherit'
                  }}
                >
                  <LogoutIcon />
                </ListItemIcon>
                {!collapsed && (
                  <ListItemText 
                    primary="Logout"
                    primaryTypographyProps={{
                      fontSize: '0.875rem',
                      fontWeight: 500
                    }}
                  />
                )}
              </ListItemButton>
            </Tooltip>
          </ListItem>
        </List>
      </Box>
    </Box>
  );

  if (isMobile) {
    return (
      <Drawer
        variant="temporary"
        open={open}
        onClose={onClose}
        ModalProps={{
          keepMounted: true // Better open performance on mobile
        }}
        sx={{
          '& .MuiDrawer-paper': {
            width: SIDEBAR_WIDTH,
            boxSizing: 'border-box'
          }
        }}
      >
        {drawerContent}
      </Drawer>
    );
  }

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH,
          boxSizing: 'border-box',
          transition: theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: theme.transitions.duration.enteringScreen
          }),
          overflowX: 'hidden'
        }
      }}
    >
      {drawerContent}
    </Drawer>
  );
};

export default Sidebar;