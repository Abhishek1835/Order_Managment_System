import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ApiErrorResponse } from '../models/procurement.models';
import { ToastService } from '../services/toast.service';

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);
  const isLoginReq = req.url.includes('/api/auth/login');

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      // Login page displays inline error / lockout banner directly
      if (isLoginReq) {
        return throwError(() => err);
      }

      const apiErr = err.error as Partial<ApiErrorResponse> | null;
      let message = apiErr?.message;

      if (!message) {
        if (err.status === 0) {
          message = 'Cannot reach the procurement server. Verify the Spring Boot API is running on port 8080.';
        } else if (err.status === 401) {
          message = 'Your session has expired. Please sign in again.';
        } else if (err.status === 403) {
          message = 'You do not have permission to perform this action.';
        } else if (err.status === 404) {
          message = 'The requested record was not found.';
        } else if (err.status === 409) {
          message = 'This action conflicts with existing data.';
        } else if (err.status >= 500) {
          message = 'A server error occurred while processing your request.';
        } else {
          message = err.message || 'Request failed.';
        }
      }

      const title = err.status === 409
        ? 'Conflict'
        : err.status === 400
          ? 'Validation issue'
          : err.status === 403
            ? 'Access denied'
            : err.status === 401
              ? 'Session expired'
              : err.status === 404
                ? 'Not found'
                : 'Request error';

      toast.error(message, title);
      return throwError(() => err);
    })
  );
};
