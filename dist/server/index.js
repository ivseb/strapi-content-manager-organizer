"use strict";
const register = () => {
};
const bootstrap = async ({ strapi }) => {
  const actions = [
    {
      section: "plugins",
      displayName: "Read Content Manager Organizer Settings",
      uid: "settings.read",
      pluginName: "content-manager-organizer"
    },
    {
      section: "plugins",
      displayName: "Update Content Manager Organizer Settings",
      uid: "settings.update",
      pluginName: "content-manager-organizer"
    }
  ];
  await strapi.admin.services.permission.actionProvider.registerMany(actions);
};
const destroy = () => {
};
const PLUGIN$2 = "content-manager-organizer";
const config$1 = ({ strapi }) => ({
  async getConfig(ctx) {
    const config2 = await strapi.plugin(PLUGIN$2).service("config").getConfig();
    ctx.body = {
      config: config2
    };
  },
  async saveConfig(ctx) {
    const config2 = await strapi.plugin(PLUGIN$2).service("config").saveConfig(ctx.request.body?.config);
    ctx.body = {
      config: config2,
      success: true
    };
  }
});
const PLUGIN$1 = "content-manager-organizer";
const contentTypes$1 = ({ strapi }) => ({
  async getContentTypes(ctx) {
    const contentTypes2 = await strapi.plugin(PLUGIN$1).service("contentTypes").getContentTypes();
    ctx.body = {
      contentTypes: contentTypes2,
      total: contentTypes2.length
    };
  }
});
const controllers = {
  config: config$1,
  contentTypes: contentTypes$1
};
const PLUGIN = "content-manager-organizer";
const readPolicy = {
  name: "admin::hasPermissions",
  config: {
    actions: [`plugin::${PLUGIN}.settings.read`]
  }
};
const updatePolicy = {
  name: "admin::hasPermissions",
  config: {
    actions: [`plugin::${PLUGIN}.settings.update`]
  }
};
const routes = {
  admin: {
    type: "admin",
    routes: [
      {
        method: "GET",
        path: "/config",
        handler: "config.getConfig",
        config: {
          policies: ["admin::isAuthenticatedAdmin", readPolicy]
        }
      },
      {
        method: "PUT",
        path: "/config",
        handler: "config.saveConfig",
        config: {
          policies: ["admin::isAuthenticatedAdmin", updatePolicy]
        }
      },
      {
        method: "GET",
        path: "/content-types",
        handler: "contentTypes.getContentTypes",
        config: {
          policies: ["admin::isAuthenticatedAdmin", updatePolicy]
        }
      }
    ]
  }
};
const DEFAULT_MENU_CONFIG = {
  stripNumericPrefix: false,
  groups: []
};
const CONFIG_KEY = "main";
const UID = "plugin::content-manager-organizer.content-manager-configuration";
function cloneDefaultConfig() {
  return JSON.parse(JSON.stringify(DEFAULT_MENU_CONFIG));
}
function normalizeId(value, existing) {
  const base = value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "group";
  let id = base;
  let index2 = 2;
  while (existing.has(id)) {
    id = `${base}-${index2}`;
    index2 += 1;
  }
  existing.add(id);
  return id;
}
function normalizeConfig(input) {
  const existingIds = /* @__PURE__ */ new Set();
  const seenItems = /* @__PURE__ */ new Set();
  const groups = Array.isArray(input?.groups) ? input.groups : [];
  return {
    stripNumericPrefix: input?.stripNumericPrefix !== false,
    groups: groups.map((group) => {
      const label = typeof group.label === "string" && group.label.trim() ? group.label.trim() : "Group";
      const id = normalizeId(typeof group.id === "string" && group.id.trim() ? group.id : label, existingIds);
      const items = Array.isArray(group.items) ? group.items.filter((item) => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()).filter((item) => {
        if (seenItems.has(item)) return false;
        seenItems.add(item);
        return true;
      }) : [];
      return {
        id,
        label,
        defaultExpanded: group.defaultExpanded === true,
        items
      };
    }).filter((group) => group.label.length > 0)
  };
}
const config = ({ strapi }) => ({
  async getConfig() {
    const result = await strapi.db.query(UID).findOne({
      where: { key: CONFIG_KEY }
    });
    if (!result?.config) {
      return cloneDefaultConfig();
    }
    return normalizeConfig(result.config);
  },
  async saveConfig(config2) {
    const normalized = normalizeConfig(config2);
    const existing = await strapi.db.query(UID).findOne({
      where: { key: CONFIG_KEY }
    });
    if (existing) {
      await strapi.db.query(UID).update({
        where: { id: existing.id },
        data: {
          config: normalized
        }
      });
    } else {
      await strapi.db.query(UID).create({
        data: {
          key: CONFIG_KEY,
          config: normalized
        }
      });
    }
    return normalized;
  }
});
function stripPrefix(text) {
  return text.replace(/^\d{1,3}\s+/, "");
}
const contentTypes = ({ strapi }) => ({
  getContentTypes() {
    return Object.entries(strapi.contentTypes).filter(([uid, schema]) => uid.startsWith("api::") && schema.kind === "collectionType").map(([uid, schema]) => {
      const singularName = schema.info?.singularName || uid.match(/^api::([^.]+)\./)?.[1] || uid;
      const displayName = schema.info?.displayName || singularName;
      return {
        uid,
        singularName,
        displayName,
        cleanDisplayName: stripPrefix(displayName)
      };
    }).sort((a, b) => a.cleanDisplayName.localeCompare(b.cleanDisplayName));
  }
});
const services = {
  config,
  contentTypes
};
const menuConfigurationSchema = {
  kind: "collectionType",
  collectionName: "content_manager_organizer_configurations",
  info: {
    singularName: "content-manager-configuration",
    pluralName: "content-manager-configurations",
    displayName: "Content Manager Configuration",
    description: "Stores the Content Manager configuration"
  },
  options: {
    draftAndPublish: false
  },
  pluginOptions: {
    "content-manager": {
      visible: false
    },
    "content-type-builder": {
      visible: false
    }
  },
  attributes: {
    key: {
      type: "string",
      required: true,
      unique: true,
      configurable: false
    },
    config: {
      type: "json",
      required: true,
      configurable: false
    }
  }
};
const index = {
  register,
  bootstrap,
  destroy,
  controllers,
  routes,
  services,
  contentTypes: {
    "content-manager-configuration": {
      schema: menuConfigurationSchema
    }
  }
};
module.exports = index;
