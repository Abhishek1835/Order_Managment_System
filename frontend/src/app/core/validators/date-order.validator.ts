import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function dateNotBefore(startField: string, endField: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const start = group.get(startField)?.value;
    const end = group.get(endField)?.value;
    if (!start || !end) return null;
    if (end < start) {
      return { dateOrder: `${endField} cannot be before ${startField}` };
    }
    return null;
  };
}
