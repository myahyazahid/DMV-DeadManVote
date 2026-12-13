import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

/** THP02/03: GoldToken + ShadowIsleCase, lalu set ShadowIsleCase sebagai minter GOLD. `npx hardhat deploy --tags ShadowIsle` */
const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy, execute, read } = hre.deployments;

  const gold = await deploy("GoldToken", { from: deployer, log: true });
  const game = await deploy("ShadowIsleCase", { from: deployer, args: [gold.address], log: true });

  const minter = await read("GoldToken", "minter");
  if (minter === "0x0000000000000000000000000000000000000000") {
    await execute("GoldToken", { from: deployer, log: true }, "setMinter", game.address);
  }
  console.log(`GoldToken:      ${gold.address}`);
  console.log(`ShadowIsleCase: ${game.address}`);
};
export default func;
func.id = "deploy_shadowIsle";
func.tags = ["ShadowIsle"];
