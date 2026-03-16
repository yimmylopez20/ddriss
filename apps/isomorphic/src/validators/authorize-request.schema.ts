import z from 'zod';

export const requestFormSchema = z.object({

  details: z.array(
    z.object({
      authorized_quantity: z.number({ required_error: 'Debe ingresar una cantidad autorizada válida' }).int().min(0, 'La cantidad autorizada debe ser 0 o mayor'),
      request_detail_id: z.number().min(1, "Debe ingresar el detalle"),
    })
  )
  .min(1, "Debe agregar al menos un detalle")
  .refine(
    (items) => items.every(item => item.request_detail_id > 0),
    { message: "Todos los detalles deben tener un detalle válido" }
  )
});

export type AuthorizedFormInput = z.infer<typeof requestFormSchema>;
