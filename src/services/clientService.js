const { getConnection, sql } = require('../config/database');

const getNextClientId = async () => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .query('SELECT MAX(CAST(CLIENTE AS INT)) as maxId FROM [dbo].[clients] WHERE CLIENTE LIKE \'%[0-9]%\'');
    
    let nextId = 1;
    if (result.recordset[0].maxId) {
      nextId = parseInt(result.recordset[0].maxId) + 1;
    }
    
    // Formatear como string de 5 dígitos con ceros a la izquierda
    return nextId.toString().padStart(6, '0');
  } catch (error) {
    console.error('Error getting next client ID:', error);
    throw error;
  }
};

const createClient = async (clientData) => {
  try {
    const pool = await getConnection();
    const nextClientId = await getNextClientId();
    
    // Obtener hora actual en formato HH:MM:SS
    const now = new Date();
    const currentTime = now.toTimeString().split(' ')[0]; // Formato HH:MM:SS
    
    // Generar GUID automático
    const generateGUID = () => {
      return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16).toUpperCase(); // Formato estándar en mayúsculas
      });
    };
    
    const autoGUID = generateGUID();
    
    // Solo insertar campos obligatorios según el script SQL
    const result = await pool.request()
      .input('CLIENTE', sql.NVarChar(50), nextClientId)
      .input('NOMBRE', sql.NVarChar, clientData.nombre || null)
      .input('CALLE', sql.NVarChar, clientData.calle || null)
      .input('NUMERO', sql.NVarChar(15), clientData.numero || null)
      .input('COLONIA', sql.NVarChar, clientData.colonia || null)
      .input('POBLA', sql.NVarChar, clientData.pobla || null)
      .input('CIUDAD', sql.NVarChar, clientData.ciudad || null)
      .input('ESTADO', sql.NVarChar, clientData.estado || null)
      .input('PAIS', sql.NVarChar, clientData.pais || 'MEXICO')
      .input('TELEFONO', sql.NVarChar, clientData.telefono || null)
      .input('DIAS', sql.Float, clientData.dias || 0)
      .input('CREDITO', sql.Float, clientData.credito || 0)
      .input('DESC1', sql.Float, clientData.desc1 || 0)
      .input('DESC2', sql.Float, clientData.desc2 || 0)
      .input('DESC3', sql.Float, clientData.desc3 || 0)
      .input('DESC4', sql.Float, clientData.desc4 || 0)
      .input('DESC5', sql.Float, clientData.desc5 || 0)
      .input('RFC', sql.NVarChar(20), clientData.rfc || 'SYS')
      .input('TIPO', sql.NVarChar(20), clientData.tipo || 'SYS')
      .input('CONTACTO', sql.NVarChar(50), clientData.contacto || null)
      .input('COBRADOR', sql.NVarChar(10), clientData.cobrador || null)
      .input('VEND', sql.NVarChar(15), clientData.vend || null)
      .input('PRECIO', sql.Float, clientData.precio || 1)
      .input('CP', sql.NVarChar(5), clientData.cp || null)
      .input('PROSPECT', sql.SmallInt, clientData.prospect || null)
      .input('REVISION', sql.NVarChar(50), clientData.revision || null)
      .input('OBSERV', sql.NVarChar(250), clientData.observ || null)
      .input('ZONA', sql.NVarChar(5), clientData.zona || 'SYS')
      .input('CORREO', sql.NVarChar(255), clientData.correo || null)
      .input('URL', sql.NVarChar(250), clientData.url || null)
      .input('SALDO', sql.Float, clientData.saldo || 0)
      .input('USUARIO', sql.NVarChar(50), clientData.usuario || 'SYS')
      .input('USUHORA', sql.NVarChar(8), currentTime)
      .input('USUFECHA', sql.DateTime, new Date())
      .input('PROVEEDOR', sql.NVarChar(20), clientData.proveedor || 'SYS')
      .input('CURB', sql.NVarChar(20), clientData.curb || 'SYS')
      .input('CORTE', sql.Int, clientData.corte || 0)
      .input('COBRO', sql.NVarChar(10), clientData.cobro || null)
      .input('CONCEPTO', sql.NVarChar(100), clientData.concepto || null)
      .input('INGRESO', sql.DateTime, new Date())
      .input('bloqueado', sql.SmallInt, clientData.bloqueado || 0)
      .input('claveweb', sql.NVarChar(10), clientData.claveweb || 'SYS')
      .input('emailcobranza', sql.NVarChar(255), clientData.emailcobranza || null)
      .input('embarcar', sql.NVarChar(100), clientData.embarcar || null)
      .input('foto', sql.NVarChar(100), clientData.foto || null)
      .input('puntos', sql.Int, clientData.puntos || 0)
      .input('recomendado', sql.NVarChar(30), clientData.recomendado || null)
      .input('comision', sql.Float, clientData.comision || 0)
      .input('nuevo', sql.NVarChar(30), clientData.nuevo || null)
      .input('localidad', sql.VarChar(50), clientData.localidad || null)
      .input('numerointerior', sql.VarChar(50), clientData.numerointerior || null)
      .input('numeroexterior', sql.VarChar(50), clientData.numeroexterior || null)
      .input('uso', sql.NVarChar(50), clientData.uso || null)
      .input('GUID', sql.NVarChar(36), autoGUID)
      .input('tiendaAsignada', sql.NVarChar(50), clientData.tiendaAsignada || 'SYS')
      .input('genero', sql.NVarChar(50), clientData.genero || null)
      .input('vigenciaInicial', sql.SmallDateTime, clientData.vigenciaInicial || null)
      .input('fechaVencimiento', sql.SmallDateTime, clientData.fechaVencimiento || null)
      .input('limitedia', sql.SmallMoney, clientData.limitedia || null)
      .input('limitemensual', sql.SmallMoney, clientData.limitemensual || null)
      .input('horario', sql.NVarChar(50), clientData.horario || null)
      .input('diasServicio', sql.NVarChar(250), clientData.diasServicio || null)
      .input('estatus', sql.NVarChar(50), clientData.estatus || 'ACTIVO')
      .input('folio', sql.NVarChar(50), clientData.folio || null)
      .input('DiaEnviar', sql.NVarChar(9), clientData.diaEnviar || null)
      .input('unidaddenegocio', sql.NVarChar(50), clientData.unidaddenegocio || 'SYS')
      .query(`
        INSERT INTO [dbo].[clients] (
          CLIENTE, NOMBRE, CALLE, NUMERO, COLONIA, POBLA, CIUDAD, ESTADO, PAIS, 
          TELEFONO, DIAS, CREDITO, DESC1, DESC2, DESC3, DESC4, DESC5, RFC, TIPO, 
          CONTACTO, COBRADOR, VEND, PRECIO, CP, PROSPECT, REVISION, OBSERV, ZONA, 
          CORREO, URL, SALDO, USUARIO, USUHORA, USUFECHA, PROVEEDOR, CURB, CORTE, 
          COBRO, CONCEPTO, INGRESO, bloqueado, claveweb, emailcobranza, embarcar, 
          foto, puntos, recomendado, comision, nuevo, localidad, numerointerior, 
          numeroexterior, uso, GUID, tiendaAsignada, genero, vigenciaInicial, 
          fechaVencimiento, limitedia, limitemensual, horario, diasServicio, 
          estatus, folio, DiaEnviar, unidaddenegocio
        ) VALUES (
          @CLIENTE, @NOMBRE, @CALLE, @NUMERO, @COLONIA, @POBLA, @CIUDAD, @ESTADO, @PAIS,
          @TELEFONO, @DIAS, @CREDITO, @DESC1, @DESC2, @DESC3, @DESC4, @DESC5, @RFC, @TIPO,
          @CONTACTO, @COBRADOR, @VEND, @PRECIO, @CP, @PROSPECT, @REVISION, @OBSERV, @ZONA,
          @CORREO, @URL, @SALDO, @USUARIO, @USUHORA, @USUFECHA, @PROVEEDOR, @CURB, @CORTE,
          @COBRO, @CONCEPTO, @INGRESO, @bloqueado, @claveweb, @emailcobranza, @embarcar,
          @foto, @puntos, @recomendado, @comision, @nuevo, @localidad, @numerointerior,
          @numeroexterior, @uso, @GUID, @tiendaAsignada, @genero, @vigenciaInicial,
          @fechaVencimiento, @limitedia, @limitemensual, @horario, @diasServicio,
          @estatus, @folio, @DiaEnviar, @unidaddenegocio
        )
      `);
    
    console.log('✅ Cliente creado exitosamente con ID:', nextClientId);
    console.log('🕐 Hora de creación:', currentTime);
    console.log('🔑 GUID generado:', autoGUID);
    console.log('📊 Datos enviados a la BD:', {
      CLIENTE: nextClientId,
      NOMBRE: clientData.nombre || null,
      TELEFONO: clientData.telefono || null,
      CORREO: clientData.correo || null,
      GUID: autoGUID,
      USUHORA: currentTime,
      USUFECHA: new Date(),
      INGRESO: new Date()
    });
    return {
      success: true,
      clientId: nextClientId,
      message: 'Cliente creado exitosamente',
      creationTime: currentTime,
      guid: autoGUID
    };
  } catch (error) {
    console.error('Error creating client:', error);
    throw error;
  }
};

const getClientById = async (clientId) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('clientId', sql.NVarChar(50), clientId)
      .query('SELECT * FROM [dbo].[clients] WHERE CLIENTE = @clientId');
    return result.recordset[0];
  } catch (error) {
    console.error('Error fetching client:', error);
    throw error;
  }
};

const searchClients = async (searchTerm) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('searchTerm', sql.NVarChar, `%${searchTerm}%`)
      .query('SELECT CLIENTE, NOMBRE, TELEFONO, CORREO, CIUDAD, ESTADO FROM [dbo].[clients] WHERE NOMBRE LIKE @searchTerm OR CLIENTE LIKE @searchTerm ORDER BY NOMBRE');
    return result.recordset;
  } catch (error) {
    console.error('Error searching clients:', error);
    throw error;
  }
};

const searchClientsByPhone = async (phone) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('phone', sql.NVarChar, phone)
      .query('SELECT * FROM [dbo].[clients] WHERE TELEFONO = @phone');
    return result.recordset[0]; // Retorna solo el primer cliente encontrado
  } catch (error) {
    console.error('Error searching client by phone:', error);
    throw error;
  }
};

const searchClientsByEmail = async (email) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('email', sql.NVarChar, email)
      .query('SELECT * FROM [dbo].[clients] WHERE CORREO = @email');
    return result.recordset[0]; // Retorna solo el primer cliente encontrado
  } catch (error) {
    console.error('Error searching client by email:', error);
    throw error;
  }
};

const updateClient = async (clientId, clientData) => {
  try {
    const pool = await getConnection();
    
    // Construir la consulta de actualización dinámicamente
    const updateFields = [];
    const inputs = {};
    
    Object.keys(clientData).forEach(key => {
      if (clientData[key] !== undefined && clientData[key] !== null) {
        updateFields.push(`${key} = @${key}`);
        inputs[key] = clientData[key];
      }
    });
    
    if (updateFields.length === 0) {
      throw new Error('No hay campos para actualizar');
    }
    
    inputs.clientId = clientId;
    
    const query = `UPDATE [dbo].[clients] SET ${updateFields.join(', ')} WHERE CLIENTE = @clientId`;
    
    const result = await pool.request()
      .input('clientId', sql.NVarChar(50), clientId)
      .query(query);
    
    console.log('✅ Cliente actualizado exitosamente:', clientId);
    return {
      success: true,
      clientId: clientId,
      message: 'Cliente actualizado exitosamente'
    };
  } catch (error) {
    console.error('Error updating client:', error);
    throw error;
  }
};

const deleteClient = async (clientId) => {
  try {
    const pool = await getConnection();
    
    const result = await pool.request()
      .input('clientId', sql.NVarChar(50), clientId)
      .query('DELETE FROM [dbo].[clients] WHERE CLIENTE = @clientId');
    
    if (result.rowsAffected[0] === 0) {
      throw new Error('Cliente no encontrado');
    }
    
    console.log('✅ Cliente eliminado exitosamente:', clientId);
    return {
      success: true,
      clientId: clientId,
      message: 'Cliente eliminado exitosamente'
    };
  } catch (error) {
    console.error('Error deleting client:', error);
    throw error;
  }
};

const getAllClients = async (limit = 100, offset = 0) => {
  try {
    const pool = await getConnection();
    const result = await pool.request()
      .input('limit', sql.Int, limit)
      .input('offset', sql.Int, offset)
      .query(`
        SELECT CLIENTE, NOMBRE, TELEFONO, CORREO, CIUDAD, ESTADO, SALDO, CREDITO, DIAS
        FROM [dbo].[clients] 
        ORDER BY NOMBRE 
        OFFSET @offset ROWS 
        FETCH NEXT @limit ROWS ONLY
      `);
    return result.recordset;
  } catch (error) {
    console.error('Error fetching all clients:', error);
    throw error;
  }
};

const getClientByPhone = async (phone) => {
  try {
    const pool = await getConnection();
    
    // Buscar por teléfono exacto o con código de país
    const result = await pool.request()
      .input('phone', sql.NVarChar, phone)
      .input('phoneWith52', sql.NVarChar, `52${phone}`)
      .query(`
        SELECT CLIENTE, NOMBRE, TELEFONO, CORREO, CIUDAD, ESTADO, SALDO, CREDITO, DIAS
        FROM [dbo].[clients] 
        WHERE TELEFONO = @phone OR TELEFONO = @phoneWith52
        ORDER BY NOMBRE
      `);
    
    if (result.recordset.length === 0) {
      return null;
    }
    
    // Retornar el primer cliente encontrado
    return result.recordset[0];
  } catch (error) {
    console.error('Error searching client by phone:', error);
    throw error;
  }
};

module.exports = {
  getNextClientId,
  createClient,
  getClientById,
  searchClients,
  searchClientsByPhone,
  searchClientsByEmail,
  getClientByPhone,
  updateClient,
  deleteClient,
  getAllClients
};
