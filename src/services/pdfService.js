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

        // Tabla de productos
        let yPosition = doc.y;
        const startX = 50;
        const colWidths = [50, 250, 80, 80, 80];

        // Encabezados de tabla
        doc.fontSize(10)
           .font('Helvetica-Bold')
           .text('#', startX, yPosition)
           .text('Producto', startX + colWidths[0], yPosition)
           .text('Cantidad', startX + colWidths[0] + colWidths[1], yPosition)
           .text('Precio U.', startX + colWidths[0] + colWidths[1] + colWidths[2], yPosition)
           .text('Subtotal', startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPosition);

        yPosition += 20;

        // Línea separadora
        doc.moveTo(startX, yPosition)
           .lineTo(startX + colWidths.reduce((a, b) => a + b, 0), yPosition)
           .stroke();

        yPosition += 10;

        // Productos
        doc.fontSize(10).font('Helvetica');
        quoteData.selectedProducts.forEach((product, index) => {
          doc.text((index + 1).toString(), startX, yPosition)
             .text(product.descrip, startX + colWidths[0], yPosition)
             .text(product.quantity.toString(), startX + colWidths[0] + colWidths[1], yPosition)
             .text(`$${product.price.toFixed(2)}`, startX + colWidths[0] + colWidths[1] + colWidths[2], yPosition)
             .text(`$${product.totalPrice.toFixed(2)}`, startX + colWidths[0] + colWidths[1] + colWidths[2] + colWidths[3], yPosition);
          
          yPosition += 15;
        });

        // Línea separadora final
        doc.moveTo(startX, yPosition)
           .lineTo(startX + colWidths.reduce((a, b) => a + b, 0), yPosition)
           .stroke();

        yPosition += 20;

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
