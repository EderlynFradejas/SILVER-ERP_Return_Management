/*
    MIT License

    Copyright (c) 2025 Christian I. Cabrera || XianFire Framework
    Mindoro State University - Philippines

    Permission is hereby granted, free of charge, to any person obtaining a copy
    of this software and associated documentation files (the "Software"), to deal
    in the Software without restriction, including without limitation the rights
    to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
    copies of the Software, and to permit persons to whom the Software is
    furnished to do so, subject to the following conditions:

    The above copyright notice and this permission notice shall be included in all
    copies or substantial portions of the Software.

    THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
    IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
    FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
    AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
    LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
    OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
    SOFTWARE.
    */
  // Firebase doesn't require predefined models.
  // Use Firestore directly in controllers or create helper functions here.
  // Collection name: "return"

  import { DataTypes } from "sequelize";
  import { sequelize } from "./db.js";

  const Return = sequelize.define("Return", {
      returnCode: {
          type: DataTypes.STRING(30),
          allowNull: false,
          unique: true
      },
      returnType: {
          type: DataTypes.ENUM(
              "Customer Return",
              "Supplier Return",
              "Stock Return",
              "Damaged Goods"
          ),
          allowNull: false
      },
      productName: {
          type: DataTypes.STRING(150),
          allowNull: false
      },
      productCode: {
          type: DataTypes.STRING(50),
          allowNull: true
      },
      quantity: {
          type: DataTypes.INTEGER,
          allowNull: false,
          validate: {
              min: 1
          }
      },
      customerSupplierName: {
          type: DataTypes.STRING(150),
          allowNull: true
      },
      reason: {
          type: DataTypes.TEXT,
          allowNull: false
      },
      productCondition: {
          type: DataTypes.ENUM(
              "Good",
              "Damaged",
              "Defective",
              "Needs Inspection"
          ),
          allowNull: false,
          defaultValue: "Needs Inspection"
      },
      stockAction: {
          type: DataTypes.ENUM(
              "Restock",
              "Quarantine",
              "Return to Supplier",
              "Dispose",
              "Pending Inspection"
          ),
          allowNull: false,
          defaultValue: "Pending Inspection"
      },
      status: {
          type: DataTypes.ENUM(
              "Pending",
              "Approved",
              "Rejected",
              "Completed"
          ),
          allowNull: false,
          defaultValue: "Pending"
      },
      requestedBy: {
          type: DataTypes.STRING(100),
          allowNull: true
      },
      approvedBy: {
          type: DataTypes.STRING(100),
          allowNull: true
      },
      remarks: {
          type: DataTypes.TEXT,
          allowNull: true
      },
      returnDate: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: DataTypes.NOW
      }
  }, {
      tableName: "returns",
      timestamps: true
  });

  export { Return, sequelize };
