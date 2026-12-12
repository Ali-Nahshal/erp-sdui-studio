using System.Text.Json;

namespace ErpSdui.Api.Application.Validation;

public sealed class LayoutSchemaValidator
{
    private static readonly HashSet<string> AllowedTypes = new(StringComparer.Ordinal)
    {
        "Section",
        "StatCard",
        "TextInput",
        "SelectInput",
        "SubmitButton"
    };

    private static readonly HashSet<string> ContainerTypes = new(StringComparer.Ordinal) { "Section" };
    private static readonly HashSet<string> FieldTypes = new(StringComparer.Ordinal) { "TextInput", "SelectInput" };

    public SchemaValidationResult Validate(JsonElement root)
    {
        var result = new SchemaValidationResult();

        if (root.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null)
        {
            result.Add("$", "Schema is required.");
            return result;
        }

        ValidateNode(root, "$", result);
        return result;
    }

    private static void ValidateNode(JsonElement node, string path, SchemaValidationResult result)
    {
        if (node.ValueKind != JsonValueKind.Object)
        {
            result.Add(path, "Node must be a JSON object.");
            return;
        }

        if (!node.TryGetProperty("id", out var idProp)
            || idProp.ValueKind != JsonValueKind.String
            || string.IsNullOrWhiteSpace(idProp.GetString()))
        {
            result.Add(path, "Property 'id' is required and must be a non-empty string.");
        }

        if (!node.TryGetProperty("type", out var typeProp)
            || typeProp.ValueKind != JsonValueKind.String
            || string.IsNullOrWhiteSpace(typeProp.GetString()))
        {
            result.Add(path, "Property 'type' is required and must be a non-empty string.");
            return;
        }

        var type = typeProp.GetString()!;
        if (!AllowedTypes.Contains(type))
        {
            result.Add(path, $"Unknown node type '{type}'. Allowed: {string.Join(", ", AllowedTypes.Order())}.");
            return;
        }

        if (!node.TryGetProperty("props", out var propsProp) || propsProp.ValueKind != JsonValueKind.Object)
        {
            result.Add(path, "Property 'props' is required and must be a JSON object.");
        }
        else
        {
            ValidateProps(type, propsProp, path + ".props", result);
        }

        var hasChildren = node.TryGetProperty("children", out var childrenProp)
            && childrenProp.ValueKind != JsonValueKind.Null;

        if (hasChildren)
        {
            if (!ContainerTypes.Contains(type))
            {
                result.Add(path, "Property 'children' is only allowed for container nodes.");
                return;
            }

            if (childrenProp.ValueKind != JsonValueKind.Array)
            {
                result.Add(path, "Property 'children' must be an array.");
                return;
            }

            var index = 0;
            foreach (var child in childrenProp.EnumerateArray())
            {
                ValidateNode(child, $"{path}.children[{index}]", result);
                index++;
            }
        }
    }

    private static void ValidateProps(string type, JsonElement props, string path, SchemaValidationResult result)
    {
        if (FieldTypes.Contains(type))
        {
            if (!props.TryGetProperty("name", out var nameProp)
                || nameProp.ValueKind != JsonValueKind.String
                || string.IsNullOrWhiteSpace(nameProp.GetString()))
            {
                result.Add(path, "Field nodes must have a non-empty string 'name'.");
            }
        }

        if (type == "SubmitButton")
        {
            if (!props.TryGetProperty("label", out var labelProp)
                || labelProp.ValueKind != JsonValueKind.String
                || string.IsNullOrWhiteSpace(labelProp.GetString()))
            {
                result.Add(path, "SubmitButton must have a non-empty string 'label'.");
            }
        }
    }
}