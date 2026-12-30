// components/auth/Login.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Paper,
  TextField,
  Button,
  Typography,
  InputAdornment,
  IconButton,
  FormControlLabel,
  Checkbox,
  Alert,
  CircularProgress,
  Fade,
  Zoom,
  InputLabel,
  FormHelperText,
  useMediaQuery,
  useTheme,
  Backdrop,
} from "@mui/material";
import {
  Visibility,
  VisibilityOff,
  Email,
  Lock,
  Smartphone,
  ArrowBack,
  ErrorOutline,
  CheckCircleOutline,
} from "@mui/icons-material";
import { useAuth } from "../../contexts/AuthContext";
import logo from "../../assets/youme-solar-logo.png";

const COLOR = "#4F7CC3";
const COLOR_LIGHT = "#7BA1DA";
const COLOR_DARK = "#3E68AD";
const COLOR_VERY_LIGHT = "#DCE8FA";
const COLOR_VERY_DARK = "#335894";

// Validation error types
const ERROR_TYPES = {
  REQUIRED: "REQUIRED",
  INVALID_EMAIL: "INVALID_EMAIL",
  INVALID_PASSWORD: "INVALID_PASSWORD",
  NETWORK_ERROR: "NETWORK_ERROR",
  SERVER_ERROR: "SERVER_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  ACCOUNT_LOCKED: "ACCOUNT_LOCKED",
  SESSION_EXPIRED: "SESSION_EXPIRED",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  RATE_LIMIT: "RATE_LIMIT",
  MAINTENANCE: "MAINTENANCE",
  PERMISSION_DENIED: "PERMISSION_DENIED",
};

const Login = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isTablet = useMediaQuery(theme.breakpoints.between("sm", "md"));

  const { login, error: authError, setError, isLoading } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: true,
  });

  const [errors, setErrors] = useState({
    email: "",
    password: "",
  });

  const [validation, setValidation] = useState({
    emailValid: false,
    passwordValid: false,
    formValid: false,
  });

  const [touched, setTouched] = useState({
    email: false,
    password: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [localError, setLocalError] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [showBackdrop, setShowBackdrop] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    message: "",
    color: "default",
  });

  // Clear errors on component mount
  useEffect(() => {
    setLocalError(null);
    setSuccessMessage("");

    localStorage.removeItem("loginLockUntil");
    localStorage.removeItem("failedAttempts");

    // Restore remember me email
    const rememberedEmail = localStorage.getItem("rememberedEmail");
    if (rememberedEmail && formData.rememberMe) {
      setFormData((prev) => ({
        ...prev,
        email: rememberedEmail,
      }));
      validateField("email", rememberedEmail);
    }
  }, []);

  // Check form validity
  useEffect(() => {
    const isFormValid = validation.emailValid && validation.passwordValid;
    setValidation((prev) => ({
      ...prev,
      formValid: isFormValid,
    }));
  }, [validation.emailValid, validation.passwordValid]);

  // Email validation
  const validateEmail = (email) => {
    if (!email) {
      return {
        valid: false,
        message: "Email is required",
        type: ERROR_TYPES.REQUIRED,
      };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return {
        valid: false,
        message: "Please enter a valid email address",
        type: ERROR_TYPES.INVALID_EMAIL,
      };
    }

    if (email.length > 100) {
      return {
        valid: false,
        message: "Email must be less than 100 characters",
        type: ERROR_TYPES.INVALID_EMAIL,
      };
    }

    return {
      valid: true,
      message: "",
      type: null,
    };
  };

  // Password validation
  const validatePassword = (password) => {
    if (!password) {
      return {
        valid: false,
        message: "Password is required",
        type: ERROR_TYPES.REQUIRED,
      };
    }

    if (password.length < 6) {
      return {
        valid: false,
        message: "Password must be at least 6 characters",
        type: ERROR_TYPES.INVALID_PASSWORD,
      };
    }

    if (password.length > 50) {
      return {
        valid: false,
        message: "Password must be less than 50 characters",
        type: ERROR_TYPES.INVALID_PASSWORD,
      };
    }

    // Calculate password strength
    let score = 0;
    let message = "";
    let color = "";

    if (password.length >= 6) score += 1;
    if (password.length >= 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[a-z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (score >= 5) {
      message = "Strong password";
      color = "success";
    } else if (score >= 3) {
      message = "Moderate password";
      color = "warning";
    } else {
      message = "Weak password";
      color = "error";
    }

    setPasswordStrength({
      score,
      message,
      color,
    });

    return {
      valid: true,
      message: "",
      type: null,
      strength: { score, message, color },
    };
  };

  // Validate individual field
  const validateField = (fieldName, value) => {
    let validationResult;

    if (fieldName === "email") {
      validationResult = validateEmail(value);
      setValidation((prev) => ({
        ...prev,
        emailValid: validationResult.valid,
      }));
    } else if (fieldName === "password") {
      validationResult = validatePassword(value);
      setValidation((prev) => ({
        ...prev,
        passwordValid: validationResult.valid,
      }));
    }

    return validationResult;
  };

  // Validate entire form
  const validateForm = () => {
    const emailValidation = validateEmail(formData.email);
    const passwordValidation = validatePassword(formData.password);

    const newErrors = {
      email: emailValidation.message,
      password: passwordValidation.message,
    };

    setErrors(newErrors);
    setValidation({
      emailValid: emailValidation.valid,
      passwordValid: passwordValidation.valid,
      formValid: emailValidation.valid && passwordValidation.valid,
    });

    return emailValidation.valid && passwordValidation.valid;
  };

  // Handle error with type
  const handleError = (error) => {
    console.error("Login error:", error);

    let errorMessage = "An unexpected error occurred. Please try again.";
    let errorType = ERROR_TYPES.SERVER_ERROR;

    if (error.type) {
      errorType = error.type;
      switch (error.type) {
        case ERROR_TYPES.REQUIRED:
          errorMessage = "Please fill in all required fields";
          break;
        case ERROR_TYPES.INVALID_EMAIL:
          errorMessage = "Please enter a valid email address";
          break;
        case ERROR_TYPES.INVALID_PASSWORD:
          errorMessage = "Please enter a valid password (min 6 characters)";
          break;
        case ERROR_TYPES.NETWORK_ERROR:
          errorMessage =
            "Network error. Please check your internet connection.";
          break;
        case ERROR_TYPES.UNAUTHORIZED:
          errorMessage = "Invalid email or password. Please try again.";
          break;
        case ERROR_TYPES.ACCOUNT_LOCKED:
          errorMessage =
            "Your account has been locked. Please contact support.";
          break;
        case ERROR_TYPES.SESSION_EXPIRED:
          errorMessage = "Your session has expired. Please login again.";
          break;
        case ERROR_TYPES.INVALID_CREDENTIALS:
          errorMessage =
            "Invalid credentials. Please check your email and password.";
          break;
        case ERROR_TYPES.RATE_LIMIT:
          errorMessage =
            error.message ||
            "Too many failed attempts. Please try again later.";
          break;
        case ERROR_TYPES.MAINTENANCE:
          errorMessage = "System is under maintenance. Please try again later.";
          break;
        case ERROR_TYPES.PERMISSION_DENIED:
          errorMessage =
            "You do not have permission to access the system. Please contact your administrator.";
          break;
        default:
          errorMessage =
            error.message || "An error occurred. Please try again.";
      }
    } else if (error.message) {
      errorMessage = error.message;
    }

    setLocalError({
      message: errorMessage,
      type: errorType,
      timestamp: new Date().toISOString(),
    });
    setError(errorMessage);

    sessionStorage.setItem(
      "lastLoginError",
      JSON.stringify({
        message: errorMessage,
        type: errorType,
        timestamp: new Date().toISOString(),
      }),
    );
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const newValue = type === "checkbox" ? checked : value;

    setFormData((prev) => ({
      ...prev,
      [name]: newValue,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }

    if (authError || localError) {
      setError("");
      setLocalError(null);
    }

    if (successMessage) {
      setSuccessMessage("");
    }

    if (touched[name]) {
      validateField(name, newValue);
    }

    if (name === "email" && formData.rememberMe) {
      localStorage.setItem("rememberedEmail", newValue);
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({
      ...prev,
      [name]: true,
    }));

    const validationResult = validateField(name, value);
    if (!validationResult.valid) {
      setErrors((prev) => ({
        ...prev,
        [name]: validationResult.message,
      }));
    } else {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  // In Login.jsx - Replace the handleSubmit function

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) {
      return;
    }

    setTouched({
      email: true,
      password: true,
    });

    if (!validateForm()) {
      if (errors.email) {
        document.getElementById("email").focus();
      } else if (errors.password) {
        document.getElementById("password").focus();
      }

      handleError({
        type: ERROR_TYPES.REQUIRED,
        message: "Please fix the errors in the form",
      });
      return;
    }

    setLoading(true);
    setShowBackdrop(true);
    setLocalError(null);
    setError("");

    await new Promise((resolve) => setTimeout(resolve, 500));

    try {
      //console.log("Calling login with:", formData.email);

      const result = await login(formData.email, formData.password);
      //console.log("Login result:", result);

      if (result?.success) {
        localStorage.removeItem("loginLockUntil");
        localStorage.removeItem("failedAttempts");

        // CORRECTED: Get user data from result.user (not from a separate user variable)
        const userData = result.user;
        const userRole = userData?.role;

        //console.log("User role after login:", userRole);

        if (!userRole) {
          throw new Error("User role not found in login response");
        }

        if (!["Head_office", "ZSM", "ASM", "TEAM"].includes(userRole)) {
          throw new Error("You do not have permission to access this system");
        }

        if (formData.rememberMe) {
          localStorage.setItem("rememberMe", "true");
          localStorage.setItem("rememberedEmail", formData.email);
        } else {
          localStorage.removeItem("rememberMe");
          localStorage.removeItem("rememberedEmail");
        }

        localStorage.setItem("lastLogin", new Date().toISOString());

        setSuccessMessage("Login successful! Redirecting to dashboard...");

        setTimeout(() => {
          if (userRole === "TEAM") {
            navigate("/attendance", { replace: true });
          } else {
            navigate("/dashboard", { replace: true });
          }
        }, 1500);
      } else {
        handleError({
          type: ERROR_TYPES.UNAUTHORIZED,
          message: result?.error || "Invalid email or password. Please try again.",
        });
      }
    } catch (err) {
      handleError({
        type: ERROR_TYPES.SERVER_ERROR,
        message: err.message || "Login failed. Please try again.",
      });
    } finally {
      setLoading(false);
      setShowBackdrop(false);
    }
  };

  const handleClickShowPassword = () => {
    setShowPassword(!showPassword);
  };

  const handleKeyDown = (e) => {
    if (isMobile && e.key === "Enter") {
      e.preventDefault();
      if (validation.formValid && !loading) {
        handleSubmit(e);
      }
    }
  };

  const handleBack = () => {
    navigate(-1);
  };

  // Display error message with icon
  const renderErrorMessage = () => {
    if (!localError && !authError) return null;

    const error = localError || {
      message: authError,
      type: ERROR_TYPES.SERVER_ERROR,
    };
    const isRateLimit = error.type === ERROR_TYPES.RATE_LIMIT;
    const isNetworkError = error.type === ERROR_TYPES.NETWORK_ERROR;
    const isPermissionError = error.type === ERROR_TYPES.PERMISSION_DENIED;

    return (
      <Fade in={true}>
        <Alert
          severity={isRateLimit || isPermissionError ? "warning" : "error"}
          icon={<ErrorOutline fontSize="small" />}
          sx={{
            width: "100%",
            mb: 1.75,
            borderRadius: "12px",
            py: 0.35,
            px: 1.5,
            fontSize: "0.82rem",
            backgroundColor: isRateLimit || isPermissionError ? "#FDEED9" : "#FADCDD",
            color: isRateLimit || isPermissionError ? "#9E6424" : "#A84E53",
            border: `1px solid ${isRateLimit || isPermissionError ? "#F5DCBC" : "#F2C4C6"}`,
            alignItems: "center",
            "& .MuiAlert-icon": {
              color: isRateLimit || isPermissionError ? "#C98A45" : "#C9686D",
              fontSize: "1.1rem",
              mr: 1,
            },
            "& .MuiAlert-action": {
              pt: 0,
            },
          }}
          onClose={() => {
            setError("");
            setLocalError(null);
          }}
        >
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ fontSize: "0.8rem", color: "inherit" }}>
              {error.message}
            </Typography>
            {isNetworkError && (
              <Typography variant="caption" sx={{ display: "block", fontSize: "0.72rem", opacity: 0.85 }}>
                Please check your internet connection and try again.
              </Typography>
            )}
            {isPermissionError && (
              <Typography variant="caption" sx={{ display: "block", fontSize: "0.72rem", opacity: 0.85 }}>
                Contact your administrator for system access.
              </Typography>
            )}
          </Box>
        </Alert>
      </Fade>
    );
  };

  // Display success message
  const renderSuccessMessage = () => {
    if (!successMessage) return null;

    return (
      <Fade in={true}>
        <Alert
          severity="success"
          icon={<CheckCircleOutline fontSize="small" />}
          sx={{
            width: "100%",
            mb: 1.75,
            borderRadius: "12px",
            py: 0.35,
            px: 1.5,
            fontSize: "0.82rem",
            backgroundColor: "#DDF3E6",
            color: "#2E734E",
            border: "1px solid #C3E8D3",
            alignItems: "center",
            "& .MuiAlert-icon": { color: "#43976B", fontSize: "1.1rem", mr: 1 },
          }}
          onClose={() => setSuccessMessage("")}
        >
          {successMessage}
        </Alert>
      </Fade>
    );
  };

  const inputSx = {
    "& .MuiOutlinedInput-root": {
      borderRadius: "12px",
      fontSize: "0.88rem",
      height: "44px",
      backgroundColor: "#F8FAFD",
      transition: "all 0.2s ease",
      "& fieldset": {
        borderColor: "#D5DFEB",
      },
      "&:hover fieldset": {
        borderColor: COLOR_LIGHT,
      },
      "&.Mui-focused": {
        backgroundColor: "#FFFFFF",
        boxShadow: "0 0 0 3px rgba(79, 124, 195, 0.14)",
      },
      "&.Mui-focused fieldset": {
        borderColor: COLOR,
        borderWidth: "1.5px",
      },
    },
    "& .MuiOutlinedInput-input": {
      py: 0,
      height: "44px",
      boxSizing: "border-box",
      "&:-webkit-autofill": {
        WebkitBoxShadow: "0 0 0 100px #F8FAFD inset",
        WebkitTextFillColor: "#141C2B",
        borderRadius: 0,
      },
    },
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        width: "100%",
        background: "radial-gradient(circle at 20% 20%, #E5EEFA 0%, #F1F5FA 52%, #E8EFF8 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: { xs: 2, sm: 3 },
        position: "relative",
        overflow: "auto",
      }}
    >
      {/* Loading Backdrop */}
      <Backdrop
        sx={{
          color: "#fff",
          zIndex: theme.zIndex.drawer + 1,
          backgroundColor: "rgba(20, 28, 43, 0.45)",
          backdropFilter: "blur(2px)",
        }}
        open={showBackdrop}
      >
        <CircularProgress size={36} color="inherit" />
      </Backdrop>

      <Box
        sx={{
          width: "100%",
          maxWidth: 400,
          mx: "auto",
        }}
      >
        {isMobile && (
          <Box sx={{ mb: 1.5, display: "flex", alignItems: "center" }}>
            <IconButton
              onClick={handleBack}
              size="small"
              sx={{
                color: COLOR,
                bgcolor: "#DCE8FA",
                "&:hover": { bgcolor: "#CDE0F7" },
                mr: 1,
              }}
            >
              <ArrowBack fontSize="small" />
            </IconButton>
            <Typography variant="caption" sx={{ color: "#4A596D", fontWeight: 600 }}>
              Back to Application
            </Typography>
          </Box>
        )}

        <Zoom in={true} timeout={450}>
          <Paper
            elevation={0}
            sx={{
              width: "100%",
              p: { xs: 2.75, sm: 3.5 },
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              borderRadius: "20px",
              bgcolor: "#FFFFFF",
              border: "1px solid #E6ECF4",
              boxShadow: "0 12px 36px rgba(30, 58, 95, 0.08)",
            }}
          >
            {/* Compact Brand Header */}
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                mb: 2.25,
              }}
            >
              <Box
                sx={{
                  width: 72,
                  height: 72,
                  borderRadius: "50%",
                  overflow: "hidden",
                  mb: 1.25,
                  boxShadow: "0 6px 18px rgba(30, 58, 95, 0.12)",
                  border: "2px solid #E6ECF4",
                  flexShrink: 0,
                }}
              >
                <img
                  src={logo}
                  alt="You & Me Solar logo"
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: "block",
                  }}
                />
              </Box>
              <Typography
                variant="h5"
                sx={{
                  textAlign: "center",
                  fontWeight: 700,
                  fontSize: "1.25rem",
                  color: "#141C2B",
                  letterSpacing: "-0.02em",
                  lineHeight: 1.25,
                }}
              >
                Welcome back
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  color: "#6C7A8E",
                  fontSize: "0.82rem",
                  mt: 0.35,
                  textAlign: "center",
                }}
              >
                Sign in to your Sunergy Tech account
              </Typography>
            </Box>

            {renderSuccessMessage()}
            {renderErrorMessage()}

            <Box
              component="form"
              id="login-form"
              onSubmit={handleSubmit}
              sx={{ width: "100%" }}
            >
              {/* Email Field */}
              <Box sx={{ mb: 1.75 }}>
                <InputLabel
                  htmlFor="email"
                  sx={{
                    mb: 0.5,
                    color: "#3B4859",
                    fontWeight: 600,
                    fontSize: "0.8rem",
                  }}
                >
                  Email Address
                </InputLabel>
                <TextField
                  fullWidth
                  id="email"
                  name="email"
                  autoComplete="email"
                  size="small"
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  onKeyDown={handleKeyDown}
                  error={touched.email && Boolean(errors.email)}
                  placeholder="Enter your email"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Email
                          sx={{
                            fontSize: "1.05rem",
                            color: touched.email && errors.email ? "#C9686D" : "#94A2B5",
                          }}
                        />
                      </InputAdornment>
                    ),
                  }}
                  sx={inputSx}
                />
                {touched.email && errors.email && (
                  <FormHelperText
                    error
                    sx={{
                      mt: 0.4,
                      mx: 0.25,
                      fontSize: "0.74rem",
                      display: "flex",
                      alignItems: "center",
                      gap: 0.4,
                      color: "#C9686D",
                    }}
                  >
                    <ErrorOutline sx={{ fontSize: "0.85rem" }} />
                    {errors.email}
                  </FormHelperText>
                )}
              </Box>

              {/* Password Field */}
              <Box sx={{ mb: 1 }}>
                <InputLabel
                  htmlFor="password"
                  sx={{
                    mb: 0.5,
                    color: "#3B4859",
                    fontWeight: 600,
                    fontSize: "0.8rem",
                  }}
                >
                  Password
                </InputLabel>
                <TextField
                  fullWidth
                  name="password"
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  size="small"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  onKeyDown={handleKeyDown}
                  error={touched.password && Boolean(errors.password)}
                  placeholder="Enter your password"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <Lock
                          sx={{
                            fontSize: "1.05rem",
                            color: touched.password && errors.password ? "#C9686D" : "#94A2B5",
                          }}
                        />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton
                          onClick={handleClickShowPassword}
                          edge="end"
                          size="small"
                          sx={{
                            color: "#6C7A8E",
                            mr: -0.25,
                            "&:hover": { color: COLOR, bgcolor: "transparent" },
                          }}
                        >
                          {showPassword ? (
                            <VisibilityOff sx={{ fontSize: "1.05rem" }} />
                          ) : (
                            <Visibility sx={{ fontSize: "1.05rem" }} />
                          )}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={inputSx}
                />
                {touched.password && errors.password && (
                  <FormHelperText
                    error
                    sx={{
                      mt: 0.4,
                      mx: 0.25,
                      fontSize: "0.74rem",
                      display: "flex",
                      alignItems: "center",
                      gap: 0.4,
                      color: "#C9686D",
                    }}
                  >
                    <ErrorOutline sx={{ fontSize: "0.85rem" }} />
                    {errors.password}
                  </FormHelperText>
                )}
              </Box>

              {/* Remember Me */}
              <FormControlLabel
                control={
                  <Checkbox
                    name="rememberMe"
                    size="small"
                    checked={formData.rememberMe}
                    onChange={handleChange}
                    sx={{
                      color: "#94A2B5",
                      "&.Mui-checked": { color: COLOR },
                    }}
                  />
                }
                label={
                  <Typography sx={{ fontSize: "0.8rem", color: "#4A596D", fontWeight: 500 }}>
                    Remember me
                  </Typography>
                }
                sx={{ mb: 1.5, ml: -0.75 }}
              />

              {/* Submit Button */}
              <Button
                type="submit"
                fullWidth
                variant="contained"
                disabled={loading}
                sx={{
                  height: 44,
                  bgcolor: COLOR,
                  color: "#fff",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  borderRadius: "12px",
                  textTransform: "none",
                  boxShadow: "0 4px 14px rgba(79, 124, 195, 0.24)",
                  "&:hover": {
                    bgcolor: COLOR_DARK,
                    boxShadow: "0 6px 18px rgba(79, 124, 195, 0.3)",
                  },
                  "&.Mui-disabled": {
                    bgcolor: COLOR_LIGHT,
                    color: "#fff",
                  },
                }}
              >
                {loading ? <CircularProgress size={20} color="inherit" /> : "Sign In"}
              </Button>
            </Box>

            {/* Compact Footer */}
            <Typography
              variant="caption"
              sx={{
                mt: 2.25,
                color: "#94A2B5",
                textAlign: "center",
                fontSize: "0.72rem",
              }}
            >
              © {new Date().getFullYear()} You &amp; Me Solar · v2.2.0
            </Typography>
          </Paper>
        </Zoom>
      </Box>
    </Box>
  );
};

export default Login;