// index.js
const AWS = require("aws-sdk");
const dynamo = new AWS.DynamoDB.DocumentClient();

exports.handler = async (event) => {
  console.log("Evento recibido:", JSON.stringify(event));

  try {
    const method = event.httpMethod || event.requestContext?.http?.method;
    const tableName = "ItemsTable";

    // ✅ GET - listar todos los items
    if (method === "GET") {
const items = await dynamo.scan({ TableName: "ItemsTable" }).promise();

const orderedItems = items.Items.map(item =>
  Object.keys(item)
    .sort() // ordena las claves alfabéticamente
    .reduce((obj, key) => {
      obj[key] = item[key];
      return obj;
    }, {})
);

return {
  statusCode: 200,
  body: JSON.stringify(orderedItems),
};
    }

    // ✅ POST - crear un nuevo item
    if (method === "POST") {
      const body = JSON.parse(event.body);
      const id = body.id || Date.now().toString(); // genera un id si no hay
      const item = { id, ...body };

      await dynamo.put({ TableName: tableName, Item: item }).promise();

      return {
        statusCode: 200,
        body: JSON.stringify({ message: "Item agregado correctamente", item }),
      };
    }
if (method === "PUT") {
  const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;

  // ✅ Asegurarse de que el id venga en el cuerpo
  const { id, ...rest } = body;

  if (!id) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Falta el campo 'id' para actualizar el item" }),
    };
  }

  // ✅ Construir expresión de actualización dinámicamente
  const updateExpression = [];
  const expressionValues = {};

  for (const [key, value] of Object.entries(rest)) {
    updateExpression.push(`${key} = :${key}`);
    expressionValues[`:${key}`] = value;
  }

  await dynamo
    .update({
      TableName: "ItemsTable",
      Key: { id },
      UpdateExpression: `set ${updateExpression.join(", ")}`,
      ExpressionAttributeValues: expressionValues,
      ReturnValues: "UPDATED_NEW",
    })
    .promise();

  return {
    statusCode: 200,
    body: JSON.stringify({ message: "Item actualizado correctamente" }),
  };
}

    // ✅ DELETE - Eliminar item por ID
if (method === "DELETE") {
  const id =
    event.pathParameters?.id ||
    (typeof event.body === "string" ? JSON.parse(event.body).id : event.body?.id);

  if (!id) {
    return {
      statusCode: 400,
      body: JSON.stringify({ message: "Falta el campo 'id' en el body o en la URL" }),
    };
  }

  await dynamo
    .delete({
      TableName: tableName,
      Key: { id },
    })
    .promise();

  return {
    statusCode: 200,
    body: JSON.stringify({ message: `Item con id ${id} eliminado correctamente` }),
  };
}


    // ❌ Método no soportado
    return {
      statusCode: 400,
      body: JSON.stringify({ message: `Método no soportado: ${method}` }),
    };
  } catch (err) {
    console.error("Error:", err);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Error interno del servidor",
        error: err.message,
      }),
    };
  }
};
