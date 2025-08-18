const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

class PDFService {
  constructor() {
    this.outputDir = path.join(__dirname, '../temp');
    this.ensureOutputDir();
  }

  ensureOutputDir() {
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  async generateQuotePDF(quoteData) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margins: {
            top: 50,
            bottom: 50,
            left: 50,
            right: 50
          }
        });

        const filename = `cotizacion_${Date.now()}.pdf`;
        const filepath = path.join(this.outputDir, filename);
        const stream = fs.createWriteStream(filepath);

        doc.pipe(stream);

        // Encabezado
        doc.fontSize(24)
           .font('Helvetica-Bold')
           .text('COTIZACIÓN', { align: 'center' });

        doc.moveDown(0.5);
        doc.fontSize(12)
           .font('Helvetica')
           .text(`Fecha: ${new Date().toLocaleDateString('es-MX')}`, { align: 'right' });

        doc.moveDown(2);

        // Información del cliente
        doc.fontSize(16)
           .font('Helvetica-Bold')
           .text('DATOS DEL CLIENTE');

        doc.moveDown(0.5);
        doc.fontSize(12)
           .font('Helvetica')
           .text(`Nombre: ${quoteData.customerData.name}`)
           .text(`Email: ${quoteData.customerData.email}`)
           .text(`Teléfono: ${quoteData.senderPhone || 'No proporcionado'}`);

        doc.moveDown(2);

        // Productos
        doc.fontSize(16)
           .font('Helvetica-Bold')
           .text('PRODUCTOS COTIZADOS');

        doc.moveDown(0.5);

        // Tabla de productos con mejor formato
        const startX = 50;
        const colWidths = [40, 280, 80, 80, 80]; // Ajustado ancho de columnas
        const totalWidth = colWidths.reduce((sum, width) => sum + width, 0);

        // Encabezados de tabla
        doc.fontSize(10)
           .font('Helvetica-Bold');

        // Dibujar encabezados con posiciones exactas y alineación
        doc.text('#', startX, doc.y);
        doc.text('Producto', startX + colWidths[0], doc.y);
        doc.text('Cantidad', startX + colWidths[0] + colWidths[1], doc.y, { width: colWidths[2], align: 'center' });
        doc.text('Precio U.', startX + colWidths[0] + colWidths[1] + colWidths[2], doc.y, { width: colWidths[3], align: 'right' });
        doc.text('Subtotal', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], doc.y, { width: colWidths[4], align: 'right' });

        doc.moveDown(1);

        // Línea separadora de encabezados
        const headerY = doc.y;
        doc.moveTo(startX, headerY)
           .lineTo(startX + totalWidth, headerY)
           .stroke();

        doc.moveDown(0.5);

        // Productos
        doc.fontSize(10)
           .font('Helvetica');

        quoteData.selectedProducts.forEach((product, index) => {
          const currentY = doc.y;
          
          // Número (alineado a la izquierda)
          doc.text((index + 1).toString(), startX, currentY);
          
          // Nombre del producto (alineado a la izquierda, con manejo de texto largo)
          const productName = product.descrip.length > 30 ? product.descrip.substring(0, 30) + '...' : product.descrip;
          doc.text(productName, startX + colWidths[0], currentY, { width: colWidths[1] });
          
          // Cantidad (centrado)
          doc.text(product.quantity.toString(), startX + colWidths[0] + colWidths[1], currentY, { width: colWidths[2], align: 'center' });
          
          // Precio unitario (alineado a la derecha)
          doc.text(`$${product.price.toFixed(2)}`, startX + colWidths[0] + colWidths[1] + colWidths[2], currentY, { width: colWidths[3], align: 'right' });
          
          // Subtotal (alineado a la derecha)
          doc.text(`$${product.totalPrice.toFixed(2)}`, startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], currentY, { width: colWidths[4], align: 'right' });
          
          // Si el nombre del producto es muy largo, agregar más espacio
          if (product.descrip.length > 30) {
            doc.moveDown(1.2);
          } else {
            doc.moveDown(0.8);
          }
        });

        // Línea separadora final
        const finalY = doc.y;
        doc.moveTo(startX, finalY)
           .lineTo(startX + totalWidth, finalY)
           .stroke();

        doc.moveDown(1);

        // Total
        doc.fontSize(14)
           .font('Helvetica-Bold')
           .text(`TOTAL: $${quoteData.totalAmount.toFixed(2)}`, { align: 'right' });

        doc.moveDown(2);

        // Pie de página
        doc.fontSize(10)
           .font('Helvetica')
           .text('Esta cotización es válida por 30 días.', { align: 'center' })
           .text('Para más información, contáctanos.', { align: 'center' });

        doc.end();

        stream.on('finish', () => {
          resolve({ filepath, filename });
        });

        stream.on('error', reject);

      } catch (error) {
        reject(error);
      }
    });
  }

  cleanupTempFile(filepath) {
    try {
      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
      }
    } catch (error) {
      console.error('Error limpiando archivo temporal:', error);
    }
  }
}

module.exports = PDFService;
