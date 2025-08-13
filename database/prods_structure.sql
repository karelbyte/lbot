-- Estructura de la tabla prods en SQL Server
-- Esta tabla debe existir en tu base de datos SQL Server

CREATE TABLE [dbo].[prods](
    [ARTICULO] [nvarchar](30) NOT NULL,
    [DESCRIP] [nvarchar](max) NULL,
    [LINEA] [nvarchar](50) NULL,
    [MARCA] [nvarchar](15) NULL,
    [PRECIO1] [float] NOT NULL,
    [PRECIO2] [float] NOT NULL,
    [PRECIO3] [float] NOT NULL,
    [PRECIO4] [float] NOT NULL,
    [PRECIO5] [float] NOT NULL,
    [PRECIO6] [float] NOT NULL,
    [PRECIO7] [float] NOT NULL,
    [PRECIO8] [float] NOT NULL,
    [PRECIO9] [float] NOT NULL,
    [PRECIO10] [float] NOT NULL,
    [EXISTENCIA] [float] NOT NULL,
    [COSTO_U] [float] NOT NULL,
    [COSTO] [float] NOT NULL,
    [UNIDAD] [nvarchar](20) NULL,
    [POR_RECIB] [float] NOT NULL,
    [POR_SURT] [float] NOT NULL,
    [IMPUESTO] [nvarchar](10) NOT NULL,
    [MINIMO] [float] NOT NULL,
    [MAXIMO] [float] NOT NULL,
    [OBSERV] [nvarchar](max) NULL,
    [COSTO_STD] [float] NOT NULL,
    [KIT] [smallint] NOT NULL,
    [SERIE] [smallint] NOT NULL,
    [LOTE] [smallint] NOT NULL,
    [INVENT] [smallint] NOT NULL,
    [IMAGEN] [nvarchar](250) NULL,
    [PARAVENTA] [smallint] NOT NULL
);

-- Crear índice en ARTICULO para búsquedas rápidas
CREATE INDEX IX_prods_ARTICULO ON [dbo].[prods] ([ARTICULO]);

-- Crear índice en DESCRIP para búsquedas de texto
CREATE INDEX IX_prods_DESCRIP ON [dbo].[prods] ([DESCRIP]);

-- Crear índice en LINEA para filtros por línea
CREATE INDEX IX_prods_LINEA ON [dbo].[prods] ([LINEA]);

-- Crear índice en MARCA para filtros por marca
CREATE INDEX IX_prods_MARCA ON [dbo].[prods] ([MARCA]);

-- Ejemplo de inserción de datos de prueba
INSERT INTO [dbo].[prods] (
    [ARTICULO], [DESCRIP], [LINEA], [MARCA], 
    [PRECIO1], [PRECIO2], [PRECIO3], [PRECIO4], [PRECIO5], 
    [PRECIO6], [PRECIO7], [PRECIO8], [PRECIO9], [PRECIO10], 
    [EXISTENCIA], [COSTO_U], [COSTO], [UNIDAD], 
    [POR_RECIB], [POR_SURT], [IMPUESTO], [MINIMO], [MAXIMO], 
    [OBSERV], [COSTO_STD], [KIT], [SERIE], [LOTE], [INVENT], 
    [IMAGEN], [PARAVENTA]
) VALUES (
    'LAP001', 'Laptop HP Pavilion 15.6"', 'Computadoras', 'HP',
    899.99, 849.99, 799.99, 749.99, 699.99,
    649.99, 599.99, 549.99, 499.99, 449.99,
    10, 600.00, 6000.00, 'PZA',
    0, 0, 'IVA16', 1, 50,
    'Laptop de alta calidad', 600.00, 0, 0, 0, 1,
    'laptop_hp.jpg', 1
);
