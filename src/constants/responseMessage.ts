export enum GeneralMessage {
    DataReturned = "Data returned",
    SomeErrorOccurred = "Some error occurred",
    ValidationFailed = "Validation failed",
    InternalServerError = "Internal Server Error"
}

export enum AuthMessage {
    UserNotFound = "User Not Found",
    EmailExists = "User with email already exists",
    OtpExpired = "OTP is expired",
    InvalidOTP = "Invalid OTP",
    OtpNotVerified = "OTP is not verified",
    InvalidCredentials = "Invalid credentials",
    UserBlocked = "You are blocked by your company",
    InvalidRefreshToken = "Invalid refresh token",
    InvalidAccessToken = "Invalid token",
    NoAccess = "You have no access",
    InvalidCurrentPassword = "Current password is invalid",

    OtpSend = "OTP Send",
    OTPResent = "OTP resent",
    RegisterOtpSent = "OTP sent to your email, verify to complete registration",
    UserRegistered = "New user created",
    UserLoggedIn = "Login successful",
    UserLoggedOut = "User is logged out",
    LoggedOutSuccessfully = "Logged out successfully",
    LoggedInSuccessfully = "Logged in successfully",
    ForgetPasswordOtpSent = "OTP sent to your email, verify to reset password",
    OtpVerified = "OTP is verified",
    PasswordReset = "Password is updated",
    TokenRefreshed = "Token refreshed",

    AccountInactive = "Your account is inactive. Please contact support.",
    GoogleOAuthNotConfigured = "Google OAuth is not configured. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to your .env file",
    AuthorizationCodeMissing = "Authorization code is missing",
    FailedToGetGoogleUserInfo = "Failed to get user information from Google",
    
   
    EmailRegisteredDifferentCompany = "Email already registered with a different company",
    RegistrationNotApproved = "Your registration is not approved yet",
    AccountNotApproved = "Your account is not approved yet",
    EmailNotVerified = "Please verify your email first",
    PasswordNotSet = "Password not set. Please use the invite link to set your password.",
    EmailNotAssociatedWithCompany = "Email is not associated with this company",
    TokenAndPasswordRequired = "Token and password are required",
    PasswordMinLength = "Password must be at least 6 characters long",
    InvalidOrExpiredInviteToken = "Invalid or expired invite token",
    InviteTokenExpired = "Invite token has expired",
    PasswordSetSuccessfully = "Password set successfully. You can now login.",
}

export enum CompanyMessage {
    CompanyNotFound = "Company not found",
    CompanyIdRequired = "Company ID is required",
    CompanyUpdatedSuccessfully = "Company updated successfully",
    EmployeeAccepted = "Employee accepted",
    EmployeeActivated = "Employee activated successfully",
    EmployeeDeactivated = "Employee deactivated successfully",
    EmployeeUpdatedSuccessfully = "Employee updated successfully",
    EmployeeProfileCreated = "Employee profile created and invite sent successfully",
    CompanyIdQueryRequired = "companyId query parameter is required",
}

export enum EmployeeMessage {
    EmployeeNotFound = "Employee not found",
    EmployeeIdRequired = "Employee ID is required",
    ActiveStatusRequired = "Active status must be a boolean",
    NameEmailPositionRequired = "Name, email, and position are required",
    EmployeeWithEmailExists = "Employee with this email already exists",
}

export enum AdminMessage {
    EmailPasswordRequired = "Email and password are required",
    AdminCredentialsNotConfigured = "Admin credentials not configured in environment variables",
    InvalidCredentials = "Invalid credentials"
}

export enum ValidationMessage {
    EmailRequired = "Please enter your email",
    EmailPasswordRequired = "Please enter email and password",
    EmailPasswordRequiredLogin = "Please enter your email and password",
    AllFieldsRequired = "Please fill in all fields",
    AllRequiredFieldsRequired = "Please fill in all required fields",
    PasswordRequired = "Password is required",
    PasswordsDoNotMatch = "Passwords do not match",
    PasswordMinLength8 = "Password must be at least 8 characters",
    PasswordMinLength6 = "Password must be at least 6 characters long",
    OTPCodeRequired = "Please enter the OTP code",
    EmailNotFound = "Email not found. Please start registration again.",
    CompanyIdNotFound = "Company ID not found",
    CompanyIdMissing = "Company ID is missing. Please use the correct link.",
    CompanyIdMissingRegistration = "Company ID is missing. Please start registration again.",
    InvalidInviteLink = "Invalid invite link. Please contact your administrator.",
    BothPasswordFieldsRequired = "Please enter both password fields",
}

export enum UserMessage {
    UserNotFound = "User not found",
    NoProfileImage = "Profile image is not given",
    ProfileImageUpdated = "Profile image is updated",
    ProfileUpdated = "Profile updated",
    UserBlocked = "User blocked",
    UserUnblocked = "User unblocked",
}

export enum SuccessMessage {
    EmployeeApproved = "Employee approved successfully!",
    EmployeeActivated = "Employee activated successfully!",
    EmployeeDeactivated = "Employee deactivated successfully!",
    LoggedOutSuccessfully = "Logged out successfully",
    EmployeeProfileCreated = "Employee profile created and invite sent successfully!",
    ProfileCompleted = "Profile completed successfully!",
    RegistrationCompleted = "Registration completed successfully! You can now login.",
    PasswordSetSuccessfully = "Password set successfully! You can now login.",
    CompanyStatusUpdated = "Company status updated successfully",
    OTPVerified = "OTP verified",
    OTPSent = "OTP sent",
    LoginSuccessful = "Login successful",
    UserRegistered = "User registered",
    OTPResent = "OTP Sent",
}