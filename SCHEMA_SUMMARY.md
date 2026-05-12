# Schema Summary

This document provides an overview of all available schema files in the inputs/schema/ directory for AI consumption.

## Page Schema
- **Location**: `inputs/schema/page/`
- **Files**:
  - `index.json`: Page configuration metadata
  - `components.json`: Array of UI components generated from src/ui-components/*

## Nodes Schema
- **Location**: `inputs/schema/nodes/`
- **Categories**:
  - **Common Nodes** (`inputs/schema/nodes/common/`):
    - `start.json`: Flow start node
    - `end.json`: Flow end node
    - `condition.json`: Conditional logic node
    - `delay.json`: Delay/wait node
    - `compute.json`: Computation/expression node
    - `mock_value.json`: Mock data generation node
    - `value_bind.json`: Variable binding node
  
  - **Device Nodes** (`inputs/schema/nodes/device/`):
    - `modbus_tcp_read.json`: Read data via Modbus TCP
    - `modbus_tcp_write.json`: Write data via Modbus TCP
    - `tcp_read.json`: Read data via TCP socket
    - `tcp_write.json`: Write data via TCP socket
    - `ttl_read.json`: Read data via TTL (serial) interface
    - `ttl_write.json`: Write data via TTL (serial) interface
  
  - **Flow Nodes** (`inputs/schema/nodes/flow/`):
    - `call_flow.json`: Call another flow as subroutine
    - `trigger_flow.json`: Trigger another flow execution

## Usage
Each schema file follows JSON Schema Draft 07 format and defines:
- Node/Component ID (nodeId or id)
- Display name and description
- Configuration properties
- Input/output definitions
- Example usage

For detailed information about a specific schema, refer to the corresponding JSON file in the inputs/schema/ directory.