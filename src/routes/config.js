"use strict";

const express = require("express");
const { getPublicConfigAsync } = require("../config/store");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const config = await getPublicConfigAsync();
    res.json(config);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
