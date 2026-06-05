const prisma = require('../utils/db');
const fs = require('fs');
const { parse } = require('csv-parse');

const getContacts = async (req, res, next) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    const take = parseInt(limit);

    const where = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { company: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (status) {
      where.status = status;
    }

    const [contacts, total] = await Promise.all([
      prisma.contact.findMany({
        where,
        skip,
        take,
        include: { assignedTo: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.contact.count({ where })
    ]);

    res.json({
      success: true,
      data: contacts,
      meta: { total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(total / take) }
    });
  } catch (error) {
    next(error);
  }
};

const createContact = async (req, res, next) => {
  try {
    const { name, email, phone, company, status, source, notes, tags, assignedToId } = req.body;
    
    if (!name) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }

    const contact = await prisma.contact.create({
      data: {
        name,
        email,
        phone,
        company,
        status,
        source,
        notes,
        tags: tags || [],
        assignedToId
      }
    });

    res.status(201).json({ success: true, data: contact, message: 'Contact created successfully' });
  } catch (error) {
    next(error);
  }
};

const getContactById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const contact = await prisma.contact.findUnique({
      where: { id },
      include: {
        assignedTo: { select: { id: true, name: true } },
        tasks: true
      }
    });

    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }

    res.json({ success: true, data: contact });
  } catch (error) {
    next(error);
  }
};

const updateContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const contact = await prisma.contact.update({
      where: { id },
      data: updateData
    });

    res.json({ success: true, data: contact, message: 'Contact updated successfully' });
  } catch (error) {
    next(error);
  }
};

const deleteContact = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.contact.delete({ where: { id } });
    res.json({ success: true, message: 'Contact deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const importContacts = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please upload a CSV file' });
    }

    const results = [];
    const errors = [];

    fs.createReadStream(req.file.path)
      .pipe(parse({ columns: true, trim: true }))
      .on('data', (data) => {
        if (!data.name || !data.email) {
          errors.push(`Row missing name or email: ${JSON.stringify(data)}`);
        } else {
          results.push({
            name: data.name,
            email: data.email,
            phone: data.phone || null,
            company: data.company || null,
            source: 'IMPORT',
            status: 'LEAD',
          });
        }
      })
      .on('end', async () => {
        // Delete the temp file
        fs.unlinkSync(req.file.path);

        if (results.length > 0) {
          try {
            await prisma.contact.createMany({
              data: results,
              skipDuplicates: true
            });
            res.json({ 
              success: true, 
              message: `${results.length} contacts imported successfully`,
              errors: errors.length > 0 ? errors : undefined
            });
          } catch (dbError) {
            next(dbError);
          }
        } else {
          res.status(400).json({ success: false, message: 'No valid data found in CSV', errors });
        }
      })
      .on('error', (err) => {
        fs.unlinkSync(req.file.path);
        next(err);
      });
  } catch (error) {
    if (req.file) fs.unlinkSync(req.file.path);
    next(error);
  }
};

module.exports = {
  getContacts,
  createContact,
  getContactById,
  updateContact,
  deleteContact,
  importContacts
};
