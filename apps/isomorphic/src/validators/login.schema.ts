import { z } from 'zod';

// form zod validation schema
export const loginSchema = z.object({
  username: z.string().nonempty('El usuario es obligatorio'),
  password: z.string().nonempty('La contraseña es obligatoria'),
  rememberMe: z.boolean().optional(),
});

// generate form types from zod validation schema
export type LoginSchema = z.infer<typeof loginSchema>;
