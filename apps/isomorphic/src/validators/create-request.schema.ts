import z from 'zod';

const baseRequestFormSchema = z.object({
    requisition_no: z
      .string({ required_error: 'Debe ingresar el número de la requisición' })
      .min(1, 'Debe ingresar el número de la requisición'),

    issue_date: z
      .string({ required_error: 'Debe ingresar la fecha de la requisición' })
      .min(1, 'Debe ingresar la fecha de la requisición'),

    status: z.enum(['Autorizada', 'Lista para recoger', 'Completada'], {
      required_error: 'Debe ingresar un estado',
    }),

    branch_receiver_id: z.number({
      required_error: 'Debe ingresar la sede que hizo la solicitud',
    }),

    delivery_date: z.preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? null : val),
      z.string().nullable().optional()
    ),

    details: z
      .array(
        z.object({
          supply_id: z
            .number({ required_error: 'Debe ingresar un insumo válido' })
            .int()
            .positive('Debe ingresar un insumo válido'),
          requested_quantity: z.number().min(1, 'Cantidad requerida inválida'),
          authorized_quantity: z
            .number()
            .min(0, 'La cantidad autorizada no puede ser negativa'),
          available_stock: z.number().nullable().optional(),
        })
      )
      .min(1, 'Debe agregar al menos un detalle')
      .refine(
        (items) => items.every((item) => item.supply_id > 0),
        { message: 'Todos los detalles deben tener un insumo válido' }
      ),
});

export const requestFormSchema = baseRequestFormSchema.refine(
  (data) =>
    data.status !== 'Completada' || Boolean(data.delivery_date && String(data.delivery_date).trim()),
  {
    path: ['delivery_date'],
    message: 'Debe ingresar la fecha de entrega cuando la solicitud está completada',
  }
);

export type RequestFormInput = z.infer<typeof requestFormSchema>;
