import z from 'zod';

export const requestFormSchema = z.object({
  requisition_no: z
    .string({ required_error: 'Debe ingresar el número de la requisición' })
    .min(1, 'Debe ingresar el número de la requisición'),
  
  issue_date: z.string({ required_error: 'Debe ingresar la fecha de la requisición' })
    .min(1, 'Debe ingresar la fecha de la requisición'),
      
  details: z.array(
    z.object({
      supply_id: z.number({ required_error: 'Debe ingresar un insumo válido' }).int().positive("Debe ingresar un insumo válido"),
  requested_quantity: z.coerce.number().min(1, "Cantidad requerida inválida"),
    })
  )
  .min(1, "Debe agregar al menos un detalle")
  .refine(
    (items) => items.every(item => item.supply_id > 0),
    { message: "Todos los detalles deben tener un insumo válido" }
  )
});

export type RequestSendInput = z.infer<typeof requestFormSchema>;
